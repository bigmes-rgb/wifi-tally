// set NODE_ENV from argument to enable portability to windows
import yargs from 'yargs'
import fs from 'fs'
import path from 'path'

import TallyContainer from './tally/TallyContainer'
import { TallyType, UdpTally } from './domain/Tally'
import UdpTallyDriver from './tally/UdpTallyDriver'
import HubBeacon from './tally/HubBeacon'
import { wifiProblem } from './tally/WifiHandover'
import { nameProblem } from './tally/TallyName'
import { isWifiMode, WifiMode } from './tally/CommandParser'
import { AppConfiguration } from './lib/AppConfiguration'
import { MixerDriver } from './lib/MixerDriver'
import express from 'express'
import { createProxyMiddleware } from 'http-proxy-middleware'
import { Server } from 'http'
import socketIo from 'socket.io'

import { SocketAwareEvent } from './lib/SocketAwareEvent'
import ServerEventEmitter from './lib/ServerEventEmitter'
import { ServerSideSocket } from './lib/SocketEvents'
import AppConfigurationPersistence from './lib/AppConfigurationPersistence'
import AtemConfiguration from './mixer/atem/AtemConfiguration'
import VmixConfiguration from './mixer/vmix/VmixConfiguration'
import ObsConfiguration from './mixer/obs/ObsConfiguration'
import RolandV8HDConfiguration from './mixer/rolandV8HD/RolandV8HDConfiguration'
import RolandV60HDConfiguration from './mixer/rolandV60HD/RolandV60HDConfiguration'
import MockConfiguration from './mixer/mock/MockConfiguration'
import TestConnector from './mixer/test/TestConnector'
import TestConfiguration from './mixer/test/TestConfiguration'
import WebTallyDriver from './tally/WebTallyDriver'
import { DefaultTallyConfiguration, TallyConfiguration } from './tally/TallyConfiguration'
import NodeMcuConnector from './flasher/NodeMcuConnector'
import TallyDevice from './flasher/TallyDevice'
import FakeNodemcu, { fakeFlashFirmware, fakeListen, fakeStream } from './flasher/FakeNodemcu'
import { logEveryPortClose } from './flasher/BoardListener'
import { lineLogger } from './flasher/LineLogger'
import { getHubInfo, listLanAddresses, OtherHubType } from './lib/HubInfo'
import { hubAddressFor, updatePlan } from './lib/LightUpdates'
import { serveLightProgram } from './tally/LightProgramRoute'
import appUpdate from './lib/AppUpdate'
import LightHealth from './tally/LightHealth'
import { pageClosedLine, pageOpenedLine, pagePath } from './lib/PageLog'

const argv = yargs.argv
if (argv.env !== undefined) {
  // @ts-ignore @TODO: setting the env is not nice, but the easiest way to be cross-platform compatible
  // @see https://github.com/wifi-tally/wifi-tally/issues/18
  process.env.NODE_ENV = argv.env
}
if (argv['with-test'] !== undefined) {
  process.env.HUB_WITH_TEST = "true"
}
const app = express()
const server = new Server(app)
// A page gets 20 s to answer the hub's heartbeat (socket.io 2 allowed 5 s; later versions chose 20). A busy computer,
// or a browser that pauses the page for a moment (OBS does that to its docks), dropped the page with 5 s, and with
// it the answer to what it had just asked.
const io = socketIo(server, { pingTimeout: 20000 })

const myEmitter = new ServerEventEmitter()
myEmitter.setMaxListeners(99)
const myConfiguration = new AppConfiguration(myEmitter)
if (myConfiguration.isTest()) {
  console.log("Starting test environment")
  myConfiguration.setMixerSelection(TestConnector.ID)
  myConfiguration.setTallyTimeoutMissing(1000)
  myConfiguration.setTallyTimeoutDisconnected(3000)
} else {
  new AppConfigurationPersistence(myConfiguration, myEmitter)
}

const myTallyContainer = new TallyContainer(myConfiguration, myEmitter)
const myUdpTallyDriver = new UdpTallyDriver(myConfiguration, myTallyContainer)
// why lights go away: power, Wi-Fi, a crash (tally/LightHealth.ts)
const myLightHealth = new LightHealth()
myUdpTallyDriver.health = myLightHealth
const lightHealthNow = () => myLightHealth.all(myTallyContainer.getUdpTallies().map(t => t.name))
// a second ACC Tally on the network makes lights go missing on one of the two; every page says so
const myHubBeacon = new HubBeacon()
myHubBeacon.on('change', (others: OtherHubType[]) => {
  if (others.length > 0) console.warn(`Another ACC Tally hub is running: ${others.map(o => `"${o.hostname}" (${o.address})`).join(", ")}. Lights follow one hub only; run only one.`)
  else console.info("No other ACC Tally hub on the network any more.")
  io.emit('hub.others', others)
})
myHubBeacon.start()
const myWebTallyDriver = new WebTallyDriver(myConfiguration, myTallyContainer)

const myMixerDriver = new MixerDriver(myConfiguration, myEmitter)

// a board unplugged while nodemcu-tool has its port open says so in the hub log, like on the hub's own ports
logEveryPortClose()

// with --with-test a pretend board is plugged in, so the light pages can be tried without hardware
const myNodeMcuConnector = (() => {
  if (!myConfiguration.isTest()) {
    // the last firmware install outlives a restart of ACC Tally: the page must not offer it again for the same symptom
    return new NodeMcuConnector(undefined, undefined, {
      installStore: { load: () => myConfiguration.getFirmwareInstall(), save: record => myConfiguration.setFirmwareInstall(record) },
    })
  }
  const fake = new FakeNodemcu()
  return new NodeMcuConnector(fake, fakeFlashFirmware(fake), { listen: fakeListen(fake), poke: async () => {}, purge: async () => {}, release: async () => {}, stream: fakeStream(fake) })
})()

// A firmware install belongs to the hub, not to the page that started it: every page hears each step, so a page
// reloaded in the middle (or a second window) shows the install that runs instead of waiting on a spinner.
myNodeMcuConnector.onFirmwareJob(job => io.emit('flasher.firmware.job', job))

// log stuff
myEmitter.on('tally.logged', ({tally, log}) => {
    let fn = console.info
    if(log.isError()) { 
      fn = console.error 
    } else if(log.isWarning()) {
      fn = console.warn
    }
    fn(`${tally.name}: ${log.message}`)
})
myEmitter.on('tally.updated', ({tallyName, stamp, outcome}) => {
  const said = { saved: `fetched program ${stamp} and restarts into it`, done: `already runs program ${stamp}`, failed: `could not fetch program ${stamp}; its own log line above says why` }[outcome]
  ;(outcome === "failed" ? console.warn : console.info)(`Update lights: ${tallyName} ${said}`)
})
myEmitter.on('program.changed', ({programs, previews}) => {
    console.info("Program/Preview was changed to ", programs, previews)
})

// socket.io server
// the desktop app's update status goes to every page as it changes
appUpdate.on('change', state => io.emit('app.update', state))
// the lights' health goes to every page when it changes, at most twice a second
let healthTimer: ReturnType<typeof setTimeout> | null = null
myLightHealth.on('change', () => {
  if (healthTimer) return
  healthTimer = setTimeout(() => { healthTimer = null; io.emit('health.state', lightHealthNow()) }, 500)
})

io.on('connection', (socket: ServerSideSocket) => {
  (socket as socketIo.Socket).setMaxListeners(99)
  const page = pagePath((socket as socketIo.Socket).handshake?.headers?.referer)
  const openedAt = Date.now()
  console.info(pageOpenedLine(page, Object.keys(io.sockets.sockets).length))
  const mixerEvents = [
    // @TODO: use event objects instead of repeating the same structure again and again
    new SocketAwareEvent(myEmitter, 'mixer.connected', socket, (socket) => {
      socket.emit('mixer.state', {
        isConnected: true
      })
    }),
    new SocketAwareEvent(myEmitter, 'mixer.disconnected', socket, (socket, problem) => {
      socket.emit('mixer.state', {
        isConnected: false,
        problem,
      })
    }),
  ]
  socket.on('events.mixer.subscribe', () => {
    mixerEvents.forEach(pipe => pipe.register())
    socket.emit('mixer.state', {
      isConnected: myMixerDriver.isConnected(),
      problem: myMixerDriver.getProblem(),
    })
  })
  socket.on('events.mixer.unsubscribe', () => {
    // @TODO: not used yet
    mixerEvents.forEach(pipe => pipe.unregister())
  })

  const programEvents = [
    new SocketAwareEvent(myEmitter, 'program.changed', socket, (socket, {programs, previews}) => {
      socket.emit('program.state', {
        programs: programs,
        previews: previews,
      })
    })
  ]
  socket.on('events.program.subscribe', () => {
    programEvents.forEach(pipe => pipe.register())

    socket.emit('program.state', {
      programs: myMixerDriver.getCurrentPrograms(),
      previews: myMixerDriver.getCurrentPreviews(),
    })
  })
  socket.on('events.program.unsubscribe', () => {
    // @TODO: not used yet
    programEvents.forEach(pipe => pipe.unregister())
  })

  const configEvents = [
    new SocketAwareEvent(myEmitter, 'config.changed.atem', socket, (socket, atemConfiguration) => {
      socket.emit('config.state.atem', atemConfiguration.toJson())
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.mock', socket, (socket, mockConfiguration) => {
      socket.emit('config.state.mock', mockConfiguration.toJson())
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.obs', socket, (socket, obsConfiguration) => {
      socket.emit('config.state.obs', obsConfiguration.toJson())
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.rolandV8HD', socket, (socket, rolandV8HDConfiguration) => {
      socket.emit('config.state.rolandV8HD', rolandV8HDConfiguration.toJson())
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.rolandV60HD', socket, (socket, rolandV60HDConfiguration) => {
      socket.emit('config.state.rolandV60HD', rolandV60HDConfiguration.toJson())
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.vmix', socket, (socket, vmixConfiguration) => {
      socket.emit('config.state.vmix', vmixConfiguration.toJson())
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.tallyconfig', socket, (socket, tallyConfiguration) => {
      socket.emit('config.state.tallyconfig', tallyConfiguration.toJson())
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.dimmer', socket, (socket, dimmer) => {
      socket.emit('config.state.dimmer', dimmer)
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.lightsOff', socket, (socket, off) => {
      socket.emit('config.state.lightsOff', off)
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.mixer', socket, (socket, mixerName) => {
      socket.emit('config.state.mixer', {mixerName, allowedMixers: MixerDriver.getAllowedMixers(myConfiguration.isDev(), myConfiguration.isTest())})
    }),
    new SocketAwareEvent(myEmitter, 'config.changed.setup', socket, (socket, setupState) => {
      socket.emit('config.state.setup', setupState)
    }),
  ]
  socket.on('events.config.subscribe', () => {
    configEvents.forEach(pipe => pipe.register())

    socket.emit('config.state.atem', myConfiguration.getAtemConfiguration().toJson())
    socket.emit('config.state.mixer', {mixerName: myConfiguration.getMixerSelection() || "", allowedMixers: MixerDriver.getAllowedMixers(myConfiguration.isDev(), myConfiguration.isTest())})
    socket.emit('config.state.mock', myConfiguration.getMockConfiguration().toJson())
    socket.emit('config.state.obs', myConfiguration.getObsConfiguration().toJson())
    socket.emit('config.state.rolandV8HD', myConfiguration.getRolandV8HDConfiguration().toJson())
    socket.emit('config.state.rolandV60HD', myConfiguration.getRolandV60HDConfiguration().toJson())
    socket.emit('config.state.vmix', myConfiguration.getVmixConfiguration().toJson())
    socket.emit('config.state.tallyconfig', myConfiguration.getTallyConfiguration().toJson())
    socket.emit('config.state.dimmer', myConfiguration.getDimmer())
    socket.emit('config.state.lightsOff', myConfiguration.getLightsOff())
    socket.emit('config.state.setup', myConfiguration.getSetupState())
  })
  socket.on('events.program.unsubscribe', () => {
    // @TODO: not used yet
    configEvents.forEach(pipe => pipe.unregister())
  })

  const tallyEvents = [
    new SocketAwareEvent(myEmitter, 'tally.changed', socket, (socket) => {
      socket.emit('tally.state', {tallies: myTallyContainer.getTalliesAsJson()})
    }),
    new SocketAwareEvent(myEmitter, 'tally.removed', socket, (socket) => {
      socket.emit('tally.state', {tallies: myTallyContainer.getTalliesAsJson()})
    }),
  ]
  socket.on('events.tally.subscribe', () => {
    tallyEvents.forEach(pipe => pipe.register())

    socket.emit('tally.state', {tallies: myTallyContainer.getTalliesAsJson()})
  })
  socket.on('events.tally.unsubscribe', () => {
    // @TODO: not used yet
    tallyEvents.forEach(pipe => pipe.unregister())
  })
  
  socket.on('tally.patch', (tallyName, tallyType, channelId) => {
    myTallyContainer.patch(tallyName, tallyType, channelId)
  })
  socket.on('tally.highlight', (tallyName, tallyType, ms?: number) => {
    myTallyContainer.highlight(tallyName, tallyType, ms)
  })
  socket.on('tally.remove', (tallyName, tallyType) => {
    if (tallyType === "web") myWebTallyDriver.remove(tallyName)
    else { myTallyContainer.remove(tallyName, tallyType); myLightHealth.forget(tallyName) }
  })
  socket.on('tally.create', (tallyName, channelId) => {
    myWebTallyDriver.create(tallyName, channelId)
  })
  // A phone scanned the director's code and picked a name. The same name again (the same phone back after its
  // screen locked, say) continues as that phone; a name a light or another phone has is refused.
  socket.on('tally.join', (name: string, channelId?: string) => {
    const others = myTallyContainer.getTallies().filter(t => !(t.type === "web" && t.name === name)).map(t => t.name)
    const problem = nameProblem(name, others)
    if (problem) { socket.emit('tally.join.result', { name, ok: false, problem: problem.replace("Another light", "Something") }); return }
    const existing = myTallyContainer.get(name, "web")
    // back again: it keeps the input the director gave it
    myWebTallyDriver.create(name, existing ? existing.channelId : channelId)
    console.info(`[phone] "${name}" ${existing ? "is back" : "joined"} from ${(socket as socketIo.Socket).handshake?.address}`)
    socket.emit('tally.join.result', { name, ok: true })
  })
  // "Change Wi-Fi on all lights": send it, then pass each light's answer to this page for a while
  socket.on('tallies.wifi.send', (ssid: string, password: string) => {
    const problem = wifiProblem(ssid, password)
    if (problem) { socket.emit('tallies.wifi.sent', { sentTo: [], problem }); return }
    const onAnswer = (answer: { tallyName: string, saved: boolean }) => socket.emit('tallies.wifi.answer', answer)
    myEmitter.on('tally.wifi', onAnswer)
    setTimeout(() => myEmitter.off('tally.wifi', onAnswer), 30000)
    socket.emit('tallies.wifi.sent', { sentTo: myUdpTallyDriver.sendWifi(ssid, password) })
  })
  // "Update lights": every connected light on an older build fetches the program from this hub (my-update.lua)
  socket.on('tallies.update.send', () => {
    const plan = updatePlan(myTallyContainer.getTallies(), programStamp)
    const onAnswer = (answer: { tallyName: string, stamp: string, outcome: "saved" | "failed" | "done" }) => socket.emit('tallies.update.answer', answer)
    myEmitter.on('tally.updated', onAnswer)
    setTimeout(() => myEmitter.off('tally.updated', onAnswer), 120000)
    const addresses = listLanAddresses()
    const sentTo = plan.behind.filter(name => {
      const tally = myTallyContainer.get(name, "udp") as UdpTally | undefined
      const hubAddress = hubAddressFor(tally?.address, addresses)
      if (!hubAddress || !programStamp) return false
      myLightHealth.expectRestart(name, "a new program")
      return myUdpTallyDriver.sendUpdate(name, hubAddress, myConfiguration.getHttpPort(), programStamp)
    })
    console.info(`Update lights: told ${sentTo.length > 0 ? sentTo.join(", ") : "no light"} to fetch program ${programStamp}` + (plan.needUsb.length > 0 ? `; ${plan.needUsb.join(", ")} need "Install now" over USB once` : ""))
    socket.emit('tallies.update.sent', { sentTo, needUsb: plan.needUsb })
  })
  // Rename a light over the network: the light saves the name, answers, and restarts under it
  socket.on('tally.rename', (tallyName: string, newName: string, tallyType?: TallyType) => {
    if (tallyType === "web") {
      // a phone takes the name at once; it must not take a light's name either, or the two would be confused
      const taken = myTallyContainer.getTallies().filter(t => !(t.type === "web" && t.name === tallyName)).map(t => t.name)
      const problem = nameProblem(newName, taken, tallyName)
      if (problem || !myTallyContainer.get(tallyName, "web")) {
        socket.emit('tally.rename.result', { tallyName, newName, outcome: "failed", problem: problem?.replace("Another light", "Something") || "This phone is not in the list any more." })
        return
      }
      myWebTallyDriver.rename(tallyName, newName)
      console.info(`[phone] "${tallyName}" renamed to "${newName}"`)
      socket.emit('tally.rename.result', { tallyName, newName, outcome: "saved" })
      return
    }
    const taken = myTallyContainer.getTallies().filter(t => t.type === "udp").map(t => t.name)
    const problem = nameProblem(newName, taken, tallyName)
    if (problem) { socket.emit('tally.rename.result', { tallyName, newName, outcome: "failed", problem }); return }
    const onAnswer = (answer: { tallyName: string, newName: string, saved: boolean }) => {
      if (answer.tallyName !== tallyName) return
      socket.emit('tally.rename.result', { tallyName, newName, outcome: answer.saved ? "saved" : "failed" })
    }
    myEmitter.on('tally.renamed', onAnswer)
    setTimeout(() => myEmitter.off('tally.renamed', onAnswer), 30000)
    if (!myUdpTallyDriver.sendName(tallyName, newName)) {
      myEmitter.off('tally.renamed', onAnswer)
      socket.emit('tally.rename.result', { tallyName, newName, outcome: "failed", problem: "This light is not on the network right now." })
      return
    }
    console.info(`[tally] "${tallyName}" is being renamed to "${newName}"`)
    myLightHealth.expectRestart(tallyName, "renamed")
    socket.emit('tally.rename.result', { tallyName, newName, outcome: "sent" })
  })
  // A Wi-Fi mode to test on one light (tally/src/my-wifi-mode.lua): it saves it, answers, and restarts into it. A light
  // from before 0.9.45 answers "wifi-failed": it does not know the message.
  socket.on('tally.wifimode', (tallyName: string, mode: WifiMode) => {
    const result = (outcome: "sent" | "saved" | "failed", problem?: string) => socket.emit('tally.wifimode.result', { tallyName, mode, outcome, problem })
    if (!isWifiMode(mode)) { result("failed", "That is not a Wi-Fi mode."); return }
    let answered = false
    const done = () => {
      answered = true
      myEmitter.off('tally.wifimode', onAnswer)
      myEmitter.off('tally.wifi', onOldLight)
      clearTimeout(timer)
    }
    const onAnswer = (answer: { tallyName: string, mode: WifiMode, saved: boolean }) => {
      if (answer.tallyName !== tallyName || answer.mode !== mode) return
      done()
      result(answer.saved ? "saved" : "failed", answer.saved ? undefined : "The light could not save it. Try again; if it keeps failing, install the light again over USB.")
    }
    const onOldLight = (answer: { tallyName: string, saved: boolean }) => {
      if (answer.tallyName !== tallyName || answer.saved) return
      done()
      result("failed", "Its program is too old for this. Update the lights (Lights page, Update lights), then try again.")
    }
    const timer = setTimeout(() => {
      if (answered) return
      done()
      result("failed", "The light did not answer. Update the lights (Lights page, Update lights), then try again.")
    }, 20000)
    myEmitter.on('tally.wifimode', onAnswer)
    myEmitter.on('tally.wifi', onOldLight)
    if (!myUdpTallyDriver.sendWifiMode(tallyName, mode)) {
      done()
      result("failed", "This light is not on the network right now.")
      return
    }
    console.info(`[tally] "${tallyName}" is asked to join the Wi-Fi in 802.11${mode}`)
    myLightHealth.expectRestart(tallyName, "a new Wi-Fi mode")
    result("sent")
  })
  socket.on('tally.settings', (tallyName, tallyType, settings) => {
    const configuration = new TallyConfiguration()
    configuration.fromJson(settings)
    myTallyContainer.updateSettings(tallyName, tallyType, configuration)
  })
  socket.on('events.webTally.subscribe', tallyName => myWebTallyDriver.subscribe(tallyName, socket))
  socket.on('events.webTally.unsubscribe', tallyName => myWebTallyDriver.unsubscribe(tallyName, socket))

  const tallyLogEvents = [
    new SocketAwareEvent(myEmitter, 'tally.logged', socket, (socket, {tally, log}) => {
      socket.emit('tally.log', {tallyId: tally.getId(), log: log.toJson()})
    }),
  ]
  socket.on('events.tallyLog.subscribe', () => {
    tallyLogEvents.forEach(pipe => pipe.register())

    const logs = myTallyContainer.getTallies().map(tally => {
      return {
        tallyId: tally.getId(),
        logs: tally.getLogs().map(log => log.toJson())
      }
    })

    socket.emit('tally.log.state', logs)
  })
  socket.on('events.tallyLog.unsubscribe', () => {
    // @TODO: not used yet
    tallyLogEvents.forEach(pipe => pipe.unregister())
  })

  const channelEvents = [
    new SocketAwareEvent(myEmitter, 'config.changed.channels', socket, (socket, channels) => {
      socket.emit('channel.state', {channels: channels.map(channel => channel.toJson())})
    }),
  ]
  socket.on('events.channel.subscribe', () => {
    channelEvents.forEach(pipe => pipe.register())

    socket.emit('channel.state', {channels: myConfiguration.getChannelsAsJson()})
  })
  socket.on('events.channel.unsubscribe', () => {
    // @TODO: not used yet
    channelEvents.forEach(pipe => pipe.unregister())
  })


  socket.on('config.change.atem', (newAtemConfiguration, newMixerName) => {
    const atem = new AtemConfiguration()
    atem.fromJson(newAtemConfiguration)
    myConfiguration.setAtemConfiguration(atem)

    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  socket.on('config.change.mock', (newMockConfiguration, newMixerName) => {
    const mock = new MockConfiguration()
    mock.fromJson(newMockConfiguration)
    myConfiguration.setMockConfiguration(mock)

    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  socket.on('config.change.null', newMixerName => {
    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  socket.on('config.change.obs', (newObsConfiguration, newMixerName) => {
    const obs = new ObsConfiguration()
    obs.fromJson(newObsConfiguration)
    myConfiguration.setObsConfiguration(obs)

    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  socket.on('config.change.rolandV8HD', (newRolandV8HDConfiguration, newMixerName) => {
    const rolandV8HD = new RolandV8HDConfiguration()
    rolandV8HD.fromJson(newRolandV8HDConfiguration)
    myConfiguration.setRolandV8HDConfiguration(rolandV8HD)

    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  socket.on('config.change.rolandV60HD', (newRolandV60HDConfiguration, newMixerName) => {
    const rolandV60HD = new RolandV60HDConfiguration()
    rolandV60HD.fromJson(newRolandV60HDConfiguration)
    myConfiguration.setRolandV60HDConfiguration(rolandV60HD)

    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  socket.on('config.change.test', (newTestConfiguration, newMixerName) => {
    const test = new TestConfiguration()
    test.fromJson(newTestConfiguration)
    myConfiguration.setTestConfiguration(test)

    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  socket.on('config.change.vmix', (newVmixConfiguration, newMixerName) => {
    const vmix = new VmixConfiguration()
    vmix.fromJson(newVmixConfiguration)
    myConfiguration.setVmixConfiguration(vmix)

    if (newMixerName) {
      myConfiguration.setMixerSelection(newMixerName)
    }
  })
  // the brightness of every light at once; the lights get it with the next state the hub sends them
  socket.on('config.change.dimmer', (dimmer: number) => {
    myConfiguration.setDimmer(dimmer)
    console.info(`Lights dimmed to ${myConfiguration.getDimmer()}%`)
  })
  // every light dark (the room used without ACC Tally), or back on; the lights follow with the next state they get
  socket.on('config.change.lightsOff', (off: boolean) => {
    myConfiguration.setLightsOff(off === true)
    console.info(myConfiguration.getLightsOff() ? "All lights switched off" : "All lights switched on again")
  })
  socket.on('config.change.tallyconfig', (conf) => {
    const configuration = new DefaultTallyConfiguration()
    configuration.fromJson(conf)
    myConfiguration.setTallyConfiguration(configuration)
  })

  socket.on('config.change.setup', completed => {
    myConfiguration.setSetupCompleted(completed === true)
  })
  socket.on('hub.others.get', () => socket.emit('hub.others', myHubBeacon.list()))
  socket.on('health.get', () => socket.emit('health.state', lightHealthNow()))
  socket.on('health.clear', (name) => myLightHealth.clear(typeof name === "string" ? name : undefined))
  // the USB tools restart the board they talk to: such a restart is no power problem
  ;(socket as any).use((packet: any[], next: () => void) => {
    if (typeof packet[0] === "string" && packet[0].startsWith("flasher.")) myLightHealth.usbActivity()
    next()
  })
  // said on every connection, so a page that reconnects after the hub restarted into a new version hears it
  socket.emit('app.update', appUpdate.get())
  socket.on('app.update.get', () => socket.emit('app.update', appUpdate.get()))
  socket.on('app.update.install', () => {
    const { current, version } = appUpdate.get()
    if (appUpdate.install()) console.info(`Restarting to update ACC Tally from ${current} to ${version}, as asked on a page`)
  })
  socket.on('app.update.check', () => {
    if (appUpdate.check()) console.info("Looking for a new version of ACC Tally, as asked on a page")
  })
  socket.on('hub.info.get', () => {
    socket.emit('hub.info', getHubInfo(myConfiguration.getTallyPort(), programStamp, hubVersion))
  })

  socket.on('flasher.device.get', (options?: { listenMs?: number, path?: string, newBoard?: boolean }) => {
    const listenMs = Math.max(1000, Math.min(180000, Number(options?.listenMs) || 6000))
    const path = typeof options?.path === "string" ? options.path : undefined
    if (options?.newBoard === true) myNodeMcuConnector.forgetInstall()
    // a check still queued when this page closes (reloaded, say) leaves the port to the page that asks next
    myNodeMcuConnector.getDevice(listenMs, path, () => (socket as socketIo.Socket).connected).then(device => {
      socket.emit('flasher.device', device.toJson())
    }).catch(e => {
      // the page waits for an answer: always give one
      console.error("Reading the board failed:", e)
      const device = new TallyDevice()
      device.errorMessage = `${e?.message || e}`
      socket.emit('flasher.device', device.toJson())
    })
  })

  // what the light prints during either watch goes into the hub log too, line by line
  socket.on('flasher.watch.start', (path: string) => {
    const lines = lineLogger(line => console.info(`[light ${path}] ${line}`))
    myNodeMcuConnector.watchNetwork(path, text => { lines.add(text); socket.emit('flasher.watch.text', text) })
      .catch(e => console.error(`Watching ${path} failed:`, e))
      .finally(() => { lines.end(); socket.emit('flasher.watch.end') })
  })
  socket.on('flasher.watch.stop', () => myNodeMcuConnector.stopNetworkWatch())
  // a finished light that drops off the hub: everything it prints while it runs, without restarting it
  socket.on('flasher.light.watch.start', (path: string) => {
    console.info(`[light ${path}] watching what it prints`)
    const lines = lineLogger(line => console.info(`[light ${path}] ${line}`))
    myNodeMcuConnector.watchLight(path, text => { lines.add(text); socket.emit('flasher.light.watch.text', text) })
      .catch(e => console.error(`Watching the light on ${path} failed:`, e))
      .finally(() => { lines.end(); console.info(`[light ${path}] watch ended`); socket.emit('flasher.light.watch.end') })
  })
  socket.on('flasher.light.watch.stop', () => myNodeMcuConnector.stopNetworkWatch())
  socket.on('flasher.bootmessage.start', (path: string) => {
    myNodeMcuConnector.readBootMessage(path, text => socket.emit('flasher.bootmessage.text', text))
      .catch(e => console.error(`Reading the start-up message on ${path} failed:`, e))
      .finally(() => socket.emit('flasher.bootmessage.end'))
  })

  socket.on('flasher.settingsIni', (path, settingsIniString) => {
    myNodeMcuConnector.writeTallySettingsIni(path, settingsIniString, (state) => {
      socket.emit('flasher.settingsIni.progress', state)
    }).catch(e => console.error("Saving the settings failed:", e))
  })

  socket.on('flasher.program', (path) => {
    myNodeMcuConnector.program(path, (state) => {
      socket.emit('flasher.program.progress', state)
    }).catch(e => console.error("Installing the tally software failed:", e))
  })

  // every page hears the install through 'flasher.firmware.job' (see onFirmwareJob above)
  socket.on('flasher.firmware', (path) => {
    myNodeMcuConnector.flashFirmware(path).catch(e => console.error("Installing the firmware failed:", e))
  })
  socket.on('flasher.firmware.job.get', () => socket.emit('flasher.firmware.job', myNodeMcuConnector.getFirmwareJob()))
  socket.on('flasher.firmware.restarted', () => myNodeMcuConnector.confirmRestart())

  socket.on('flasher.wiring.start', (path, profile) => {
    myNodeMcuConnector.startWiringTest(path, profile).then(state => socket.emit('flasher.wiring.state', state))
      .catch(e => socket.emit('flasher.wiring.state', { active: false, error: `${e?.message || e}` }))
  })
  socket.on('flasher.wiring.show', (profile, operator, stage) => {
    myNodeMcuConnector.wiringTestShow(profile, operator, stage).then(state => socket.emit('flasher.wiring.state', state))
      .catch(e => socket.emit('flasher.wiring.state', { active: false, error: `${e?.message || e}` }))
  })
  socket.on('flasher.wiring.stop', () => {
    myNodeMcuConnector.stopWiringTest().then(state => socket.emit('flasher.wiring.state', state))
      .catch(e => socket.emit('flasher.wiring.state', { active: false, error: `${e?.message || e}` }))
  })
  socket.on('disconnect', (reason?: string) => {
    console.info(pageClosedLine(page, Date.now() - openedAt, reason, myNodeMcuConnector.getFirmwareJob()))
    // the person closed the page in the middle of a wiring test
    if (myNodeMcuConnector.getWiringTestState().active) {
      myNodeMcuConnector.stopWiringTest().catch(e => console.error(e))
    }
    // or while watching a light join the Wi-Fi
    myNodeMcuConnector.stopNetworkWatch()
  })
})

// the light program for lights updating over the network (see LightProgramRoute.ts and tally/src/my-update.lua)
app.get('/tally/lfs.img', serveLightProgram(() => NodeMcuConnector.getLocalFile("lfs.img")))
// this hub's version, from its package.json (src/server.js sits one folder below it, in development and in a release)
const hubVersion: string | undefined = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8")).version
  } catch (e) {
    return undefined
  }
})()
// which build of the light program this hub ships; read once, it changes only with the hub
let programStamp: string | undefined
NodeMcuConnector.getProgramStamp().then(stamp => {
  programStamp = stamp
  console.info(stamp ? `Light program ${stamp} is here for lights to fetch over the network` : "No light program to give to lights over the network")
})

if (myConfiguration.isDev()) {
  const proxyPort = process.env.DEV_PROXY_PORT || 3001
  console.info(`Serving frontend via proxy. The React dev server is expected to run on port ${proxyPort}.`)

  app.use('/', createProxyMiddleware({ 
    target: `http://localhost:${proxyPort}`, 
    changeOrigin: true, 
    ws: true,
    onError: (err: any, req, res) => {
      if (typeof res.writeHead === "function") {
        res.writeHead(500, {
          'Content-Type': 'text/plain',
        });
        if (err && err.code === "ECONNREFUSED") {
          res.end(`Could not connect to server on http://localhost:${proxyPort}. Is the react dev server running?\nTo fix it run:\n    npm run start:frontend`)
        } else {
          res.end("The proxy reported an error: \n" + err.toString())
        }
      }
    },
  }))
} else {
  const publicDirName = "frontend"
  console.info(`Serving frontend from directory ${publicDirName}`)
  app.use('/', express.static(`${__dirname}/${publicDirName}/`))

  // fetch all route to allow deep-links into the application
  app.get('*', function(req, res) {
    res.sendFile(`${__dirname}/${publicDirName}/index.html`)
  })
}



server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    // the Electron wrapper shows the message of an uncaught error in a dialog; make it a sentence
    // code EADDRINUSE: the Electron wrapper shows this one in a dialog and quits instead of carrying on
    throw Object.assign(new Error(`ACC Tally is already running: port ${myConfiguration.getHttpPort()} is in use. Quit the other copy from the tray icon (right-click, Exit) and start this one again.`), { code: 'EADDRINUSE' })
  }
  throw err
})
server.listen(myConfiguration.getHttpPort(), () => {
  console.log(`Web Server available on http://localhost:${myConfiguration.getHttpPort()}`)
})
