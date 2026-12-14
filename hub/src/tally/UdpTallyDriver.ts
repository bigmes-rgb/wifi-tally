import { ConnectionState, UdpTally } from '../domain/Tally'
import dgram from 'dgram'
import { ChannelList } from '../lib/MixerCommunicator'
import { AppConfiguration } from '../lib/AppConfiguration'
import CommandParser, { InvalidCommandError, WifiMode } from './CommandParser'
import CommandCreator from './CommandCreator'
import TallyContainer from './TallyContainer'
import Log, { Severity } from '../domain/Log'
import LightHealth from './LightHealth'

// - handles connections with Tallies.
// - emits signals when tallies connect, go missing or disconnect
class UdpTallyDriver {
    // why lights go away (LightHealth.ts); the server sets it
    health?: LightHealth
    io: dgram.Socket
    container: TallyContainer
    configuration: AppConfiguration
    lastTallyReport: Map<string, Date> = new Map()
    // how long the page gets to show "renamed" before the light's card changes its name
    static renameDelayMs = 1500
    private timers: ReturnType<typeof setInterval>[] = []

    constructor(configuration: AppConfiguration, container: TallyContainer) {
        this.configuration = configuration
        this.container = container
        this.container.addUdpTallyDriver(this)

        this.io = this.open()

        // check that all tallies are still reporting regularily
        this.timers.push(setInterval(() => {
            const now = new Date()
            this.container.getUdpTallies().forEach(tally => {
                this.health?.observe(tally.name, this.isLit(tally))
                const lastTallyReportDate = this.lastTallyReport.get(tally.name)
                if(!lastTallyReportDate) {
                    tally.state = ConnectionState.DISCONNECTED
                } else {
                    const diff = now.getTime() - lastTallyReportDate.getTime() // milliseconds
                    if(diff > this.configuration.getTallyTimeoutDisconnected()) {
                        if(tally.state !== ConnectionState.DISCONNECTED) {
                            tally.state = ConnectionState.DISCONNECTED
                            this.container.update(tally)
                            this.container.addLog(tally.name, "udp", new Log(new Date(), Severity.STATUS, `Tally got disconnected after not reporting for ${diff}ms`))
                        }
                    } else if(diff > this.configuration.getTallyTimeoutMissing()) {
                        if(tally.state !== ConnectionState.MISSING) {
                            this.health?.wentQuiet(tally.name)
                            tally.state = ConnectionState.MISSING
                            this.container.update(tally)
                            this.container.addLog(tally.name, "udp", new Log(new Date(), Severity.STATUS, `Tally got missing. It has not reported for ${diff}ms`))
                        }
                    }
                }
            })
        }, 500))

        // send keep-alive messages
        // - show the tally, we are still here
        // - compensate for lost packages
        this.timers.push(setInterval(() => {
            this.container.getUdpTallies().forEach(tally => {
                this.updateTallyState(tally, this.container.lastPrograms, this.container.lastPreviews)
            })
        }, 1000 / this.configuration.getTallyKeepAlivesPerSecond()))
    }

    // How long the hub waits before it opens the lights' port again after it failed.
    static reopenAfterMs = 2000
    // set while the port is failed and about to open again: nothing is sent meanwhile
    private down = false
    private closed = false
    private reopenTimer?: ReturnType<typeof setTimeout>
    // a send that failed is logged once, until one gets through again
    private sendFailing = false

    // The port every light talks to. Windows reports a network hiccup (Wi-Fi or cable reconnecting, the computer
    // waking up, the network changing) as an error on it. The hub used to close the port for good then: from that
    // moment it heard no light at all until ACC Tally was restarted, and every light showed "disconnected" while
    // still running. Now it opens the port again by itself, and the lights, which call the hub every second, are
    // back within seconds.
    private open(): dgram.Socket {
        const io = dgram.createSocket('udp4')
        io.on('error', (err) => this.failed(io, err))
        io.on('message', (msg, rinfo) => this.received(msg, rinfo))
        io.on('listening', () => {
            const address = io.address()
            console.log(`Listening for Tallies on ${address.address}:${address.port}`)
            if (this.down) {
                this.down = false
                this.health?.hubListening()
            }
        })
        io.bind(this.configuration.getTallyPort())
        return io
    }

    private failed(io: dgram.Socket, err: Error) {
        if (io !== this.io || this.closed) return
        console.error(`The lights' network port failed (${err.message}). Opening it again in ${UdpTallyDriver.reopenAfterMs / 1000} s.`)
        if (!this.down) {
            this.down = true
            this.health?.hubDeaf()
        }
        try { io.close() } catch (e) { /* already closed */ }
        if (this.reopenTimer) clearTimeout(this.reopenTimer)
        this.reopenTimer = setTimeout(() => {
            this.reopenTimer = undefined
            if (!this.closed) this.io = this.open()
        }, UdpTallyDriver.reopenAfterMs)
    }

    // a light's message
    private received(msg: Buffer, rinfo: dgram.RemoteInfo) {
        try {
            const command = CommandParser.parse(msg.toString().trim())
            if (command.command === "tally-ho") {
                const {tallyName, program} = command
                this.tallyReported(tallyName, rinfo, program)
            } else if (command.command === "log") {
                const {tallyName, log} = command
                this.tallyReported(tallyName, rinfo)
                this.container.addLog(tallyName, "udp", log)
                this.health?.logged(tallyName, log.message)
            } else if (command.command === "health") {
                this.tallyReported(command.tallyName, rinfo)
                this.health?.report(command.tallyName, command.uptime, command.heap, command.rssi, command.wifiMode)
            } else if (command.command === "wifi-answer") {
                this.tallyReported(command.tallyName, rinfo)
                this.container.emitter.emit('tally.wifi', { tallyName: command.tallyName, saved: command.saved })
            } else if (command.command === "wifimode-answer") {
                this.tallyReported(command.tallyName, rinfo)
                this.container.emitter.emit('tally.wifimode', { tallyName: command.tallyName, mode: command.mode, saved: command.saved })
            } else if (command.command === "update-answer") {
                this.tallyReported(command.tallyName, rinfo)
                this.container.emitter.emit('tally.updated', { tallyName: command.tallyName, stamp: command.stamp, outcome: command.outcome })
            } else if (command.command === "name-answer") {
                this.tallyReported(command.tallyName, rinfo)
                this.container.emitter.emit('tally.renamed', { tallyName: command.tallyName, newName: command.newName, saved: command.saved })
                // The light restarts under its new name: its channel and settings move over to it. A moment
                // after the answer, so the page can show "renamed" before the card changes its name; the
                // light takes seconds to come back, so nothing reports under the new name before then.
                if (command.saved && command.newName) {
                    const { tallyName, newName } = command
                    setTimeout(() => {
                        this.container.rename(tallyName, "udp", newName)
                        this.health?.rename(tallyName, newName)
                        const at = this.lastTallyReport.get(tallyName)
                        if (at) this.lastTallyReport.set(newName, at)
                        this.lastTallyReport.delete(tallyName)
                    }, UdpTallyDriver.renameDelayMs)
                }
            } else {
                // typescript should complain if we missed a command
                ((_: never) => {})(command)
            }
        } catch (e) {
            if (e instanceof InvalidCommandError) {
                console.warn(e.message)
            } else {
                throw e
            }
        }
    }

    // every message to a light goes through here: a failed send is logged, never thrown at the hub
    private send(message: string, port: number, address: string) {
        if (this.down || this.closed) return
        try {
            this.io.send(message, port, address, (err) => {
                if (err && !this.sendFailing) {
                    this.sendFailing = true
                    console.warn(`Could not send to the light at ${address}:${port} (${err.message}). Is the computer's network up?`)
                } else if (!err) {
                    this.sendFailing = false
                }
            })
        } catch (e) {
            console.warn(`Could not send to the light at ${address}:${port}: ${(e as Error).message}`)
        }
    }

    // stops the timers and the socket (tests; the hub itself runs until it exits)
    close() {
        this.closed = true
        this.timers.forEach(timer => clearInterval(timer))
        this.timers = []
        if (this.reopenTimer) clearTimeout(this.reopenTimer)
        try { this.io.close() } catch (e) { /* already closed */ }
    }

    // on air or flashing: its LEDs draw the most current, which is when a weak power supply gives way
    private isLit(tally: UdpTally) {
        if (this.resting(this.container.lastPrograms) && !tally.isHighlighted()) return false
        const state = CommandCreator.getState(tally, this.container.lastPrograms, this.container.lastPreviews)
        return state === "on-air" || state === "highlight"
    }

    private tallyReported(tallyName: string, rinfo: dgram.RemoteInfo, program?: string) {
        this.lastTallyReport.set(tallyName, new Date())
        let tally = this.container.getOrCreate(tallyName, "udp") as UdpTally
        this.health?.heard(tallyName, this.isLit(tally))
        const oldState = tally.state
        const oldAddress = tally.address
        const oldPort = tally.port
        const oldProgram = tally.program

        tally.state = ConnectionState.CONNECTED
        tally.address = rinfo.address
        tally.port = rinfo.port
        // only "tally-ho" carries the build; a light's other messages leave what it last said
        if (program !== undefined) tally.program = program

        if (oldState !== tally.state || oldAddress !== tally.address || oldPort !== tally.port || oldProgram !== tally.program) {
            this.container.update(tally)
        }
        return tally
    }

    // Hands every connected light a new Wi-Fi, to use once its current network goes away (see the
    // tally's handleWifi). Name and password go as hex, so no character can break the message.
    // Returns the names of the lights it was sent to; each answers "wifi-saved" or "wifi-failed".
    sendWifi(ssid: string, password: string): string[] {
        const hex = (s: string) => Buffer.from(s, "utf8").toString("hex")
        const command = `wifi ${hex(ssid)} ${hex(password)}`
        const sentTo: string[] = []
        this.container.getTallies().forEach(tally => {
            if (tally instanceof UdpTally && tally.isConnected()) {
                this.send(command, tally.port, tally.address)
                sentTo.push(tally.name)
            }
        })
        return sentTo
    }

    // Sends one light a new name (see the tally's handleSetting). It answers "name-saved" and restarts under the new
    // name, or "name-failed". Returns false when the light is not on the network now.
    sendName(tallyName: string, newName: string): boolean {
        const tally = this.container.get(tallyName, "udp")
        if (!(tally instanceof UdpTally) || !tally.isConnected()) return false
        this.send(`name ${Buffer.from(newName, "utf8").toString("hex")}`, tally.port, tally.address)
        return true
    }

    // Tells one light the Wi-Fi mode to join in (see tally/src/my-wifi-mode.lua): b or g to test their range, n for the
    // usual one. It answers "wifimode-saved" and restarts into it, or "wifimode-failed"; a light from before 0.9.45
    // answers "wifi-failed". Returns false when the light is not on the network now.
    sendWifiMode(tallyName: string, mode: WifiMode): boolean {
        const tally = this.container.get(tallyName, "udp")
        if (!(tally instanceof UdpTally) || !tally.isConnected()) return false
        this.send(`wifi mode ${mode}`, tally.port, tally.address)
        return true
    }

    // Tells one light where to fetch the hub's current program (see tally/src/my-update.lua). It answers
    // "update-saved" and restarts into it, "update-done" when it already runs it, or "update-failed".
    // Returns false when the light is not on the network now.
    sendUpdate(tallyName: string, hubAddress: string, hubPort: number, stamp: string): boolean {
        const tally = this.container.get(tallyName, "udp")
        if (!(tally instanceof UdpTally) || !tally.isConnected()) return false
        this.send(`update ${hubAddress} ${hubPort} ${stamp}`, tally.port, tally.address)
        return true
    }

    // A switcher gone this long (the service is over, or the room is used without it) lets the lights rest dark instead
    // of blinking blue at the camera operators. The lights rest by themselves too when no hub talks to them at all.
    static restAfterNoSwitcherMs = 5 * 60 * 1000
    static readonly DARK = "O000/000/000 S000/000/000"
    private switcherLostAt: number | null = null

    // dark: switched off on the page, or the switcher gone for a while. A flash still shows, to find a light.
    resting(programs: ChannelList): boolean {
        if (this.configuration.getLightsOff()) return true
        if (programs !== null) { this.switcherLostAt = null; return false }
        if (this.switcherLostAt === null) this.switcherLostAt = Date.now()
        return Date.now() - this.switcherLostAt >= UdpTallyDriver.restAfterNoSwitcherMs
    }

    updateTallyState(tally: UdpTally, programs: ChannelList, previews: ChannelList) {
        if(tally.isActive()) {
            const command = this.resting(programs) && !tally.isHighlighted()
                ? UdpTallyDriver.DARK
                : CommandCreator.createStateCommand(tally, programs, previews, this.configuration.getTallyConfiguration(), this.configuration.getDimmer())
            this.send(command, tally.port, tally.address)
        }
    }
}

export default UdpTallyDriver