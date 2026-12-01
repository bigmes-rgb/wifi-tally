import {MixerDriver} from './MixerDriver'
import Channel from '../domain/Channel'
import ServerEventEmitter from './ServerEventEmitter'
import AtemConfiguration from '../mixer/atem/AtemConfiguration'
import MockConfiguration from '../mixer/mock/MockConfiguration'
import ObsConfiguration from '../mixer/obs/ObsConfiguration'
import RolandV8HDConfiguration from '../mixer/rolandV8HD/RolandV8HDConfiguration'
import RolandV60HDConfiguration from '../mixer/rolandV60HD/RolandV60HDConfiguration'
import VmixConfiguration from '../mixer/vmix/VmixConfiguration'
import NullConfiguration from '../mixer/null/NullConfiguration'
import { Configuration } from '../mixer/interfaces'
import Tally from '../domain/Tally'
import TestConfiguration from '../mixer/test/TestConfiguration'
import { DefaultTallyConfiguration } from '../tally/TallyConfiguration'

export class AppConfiguration extends Configuration {
    emitter: ServerEventEmitter
    atemConfiguration: AtemConfiguration
    mockConfiguration: MockConfiguration
    nullConfiguration: NullConfiguration
    obsConfiguration: ObsConfiguration
    rolandV8HDConfiguration: RolandV8HDConfiguration
    rolandV60HDConfiguration: RolandV60HDConfiguration
    testConfiguration: TestConfiguration
    vmixConfiguration: VmixConfiguration
    tallyConfiguration: DefaultTallyConfiguration
    tallies: Tally[]
    channels: Channel[]
    mixerSelection?: string
    // the first-run wizard was finished (or dismissed) once
    setupCompleted: boolean
    // the last NodeMCU firmware install, as NodeMcuConnector keeps it (it checks what it reads back)
    firmwareInstall?: object
    tallyPort: number
    tallyHighlightTime: number
    // brightness of every light at once, on top of each light's own settings, in percent (10..100)
    dimmer: number
    // every light dark, for when the room is used without ACC Tally (another church); saved, so a restart keeps it
    lightsOff: boolean
    tallyKeepAlivesPerSecond: number
    tallyTimeoutDisconnected: number
    tallyTimeoutMissing: number

    constructor(emitter: ServerEventEmitter) {
        super()
        this.emitter = emitter
        this.atemConfiguration = new AtemConfiguration()
        this.mockConfiguration = new MockConfiguration()
        this.nullConfiguration = new NullConfiguration()
        this.obsConfiguration = new ObsConfiguration()
        this.rolandV8HDConfiguration = new RolandV8HDConfiguration()
        this.rolandV60HDConfiguration = new RolandV60HDConfiguration()
        this.testConfiguration = new TestConfiguration()
        this.vmixConfiguration = new VmixConfiguration()
        this.tallyConfiguration = new DefaultTallyConfiguration()
        this.tallies = []
        this.channels = MixerDriver.defaultChannels
        this.setupCompleted = false

        this.tallyPort = 7411
        this.tallyHighlightTime = 1000 // ms
        this.dimmer = 100
        this.lightsOff = false
        this.tallyKeepAlivesPerSecond = 10
        this.tallyTimeoutDisconnected = 30000 // ms
        this.tallyTimeoutMissing = 3000 //ms
    }

    protected loadChannelArray(fieldName: string, setter: (value:Channel[]) => void, data: object) {
        const value = data[fieldName]
        if (value === undefined || value === null) {
            // value is not set
            return
        } else if (Array.isArray(value)) {
            try {
                setter(value.map(c => Channel.fromJson(c)))
            } catch (err) {
                console.error(`error loading property "${fieldName}" of configuration: ${err}`)
                return
            }
        } else {
            console.error(`error loading property "${fieldName}": invalid type ${typeof value}`)
        }
    }

    protected loadTallyArray(fieldName: string, setter: (value:Tally[]) => void, data: object) {
        const value = data[fieldName]
        if (value === undefined || value === null) {
            // value is not set
            return
        } else if (Array.isArray(value)) {
            try {
                setter(value.map(t => Tally.fromJsonForSave(t)))
            } catch (err) {
                console.error(`error loading property "${fieldName}" of configuration: ${err}`)
                return
            }
        } else {
            console.error(`error loading property "${fieldName}": invalid type ${typeof value}`)
        }
    }

    fromJson(data: any): void {
        if (data.atem) {
            this.atemConfiguration.fromJson(data.atem)
        }
        if (data.mock) {
            this.mockConfiguration.fromJson(data.mock)
        }
        if (data.null) {
            this.nullConfiguration.fromJson(data.null)
        }
        if (data.obs) {
            this.obsConfiguration.fromJson(data.obs)
        }
        if (data.rolandV8HD) {
            this.rolandV8HDConfiguration.fromJson(data.rolandV8HD)
        }
        if (data.rolandV60HD) {
            this.rolandV60HDConfiguration.fromJson(data.rolandV60HD)
        }
        if (data.test) {
            this.testConfiguration.fromJson(data.test)
        }
        if (data.vmix) {
            this.vmixConfiguration.fromJson(data.vmix)
        }
        if (data.tallyDefaults) {
            this.tallyConfiguration.fromJson(data.tallyDefaults)
        }
        this.loadString("mixer", this.setMixerSelection.bind(this), data)
        if (typeof data.dimmer === "number") {
            this.setDimmer(data.dimmer)
        }
        if (typeof data.lightsOff === "boolean") {
            this.setLightsOff(data.lightsOff)
        }
        if (typeof data.setupCompleted === "boolean") {
            this.setSetupCompleted(data.setupCompleted)
        }
        this.loadChannelArray("channels", this.setChannels.bind(this), data)
        this.loadTallyArray("tallies", this.setTallies.bind(this), data)
        if (typeof data.firmwareInstall === "object" && data.firmwareInstall !== null) {
            this.firmwareInstall = data.firmwareInstall
        }
    }
    toJson(): object {
        return {
            mixer: this.mixerSelection,
            setupCompleted: this.setupCompleted,
            firmwareInstall: this.firmwareInstall,
            atem: this.atemConfiguration.toJson(),
            mock: this.mockConfiguration.toJson(),
            "null": this.nullConfiguration.toJson(),
            obs: this.obsConfiguration.toJson(),
            rolandV8HD: this.rolandV8HDConfiguration.toJson(),
            rolandV60HD: this.rolandV60HDConfiguration.toJson(),
            test: this.testConfiguration.toJson(),
            vmix: this.vmixConfiguration.toJson(),
            tallyDefaults: this.tallyConfiguration.toJson(),
            dimmer: this.dimmer,
            lightsOff: this.lightsOff,
            tallies: this.tallies.map(tally => tally.toJsonForSave()),
            channels: this.channels.map(channel => channel.toJson()),
        }
    }
    clone(): AppConfiguration {
        const clone = new AppConfiguration(this.emitter)
        clone.fromJson(this.toJson())
        return clone
    }

    getAtemConfiguration() {
        return this.atemConfiguration.clone()
    }

    setAtemConfiguration(atemConfiguration: AtemConfiguration) {
        this.atemConfiguration = atemConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.atem", this.atemConfiguration)
    }

    getMockConfiguration() {
        return this.mockConfiguration.clone()
    }

    setMockConfiguration(mockConfiguration: MockConfiguration) {
        this.mockConfiguration = mockConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.mock", this.mockConfiguration)
    }

    getNullConfiguration() {
        return this.nullConfiguration.clone()
    }

    setNullConfiguration(nullConfiguration: NullConfiguration) {
        this.nullConfiguration = nullConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.null", this.nullConfiguration)
    }

    getObsConfiguration() {
        return this.obsConfiguration.clone()
    }

    setObsConfiguration(obsConfiguration: ObsConfiguration) {
        this.obsConfiguration = obsConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.obs", this.obsConfiguration)
    }

    getRolandV8HDConfiguration() {
        return this.rolandV8HDConfiguration.clone()
    }

    setRolandV8HDConfiguration(rolandV8HDConfiguration: RolandV8HDConfiguration) {
        this.rolandV8HDConfiguration = rolandV8HDConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.rolandV8HD", this.rolandV8HDConfiguration)
    }

    getRolandV60HDConfiguration() {
        return this.rolandV60HDConfiguration.clone()
    }

    setRolandV60HDConfiguration(rolandV60HDConfiguration: RolandV60HDConfiguration) {
        this.rolandV60HDConfiguration = rolandV60HDConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.rolandV60HD", this.rolandV60HDConfiguration)
    }

    getTestConfiguration() {
        return this.testConfiguration.clone()
    }

    setTestConfiguration(testConfiguration: TestConfiguration) {
        this.testConfiguration = testConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.test", this.testConfiguration)
    }

    getVmixConfiguration() {
        return this.vmixConfiguration.clone()
    }

    setVmixConfiguration(vmixConfiguration: VmixConfiguration) {
        this.vmixConfiguration = vmixConfiguration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.vmix", this.vmixConfiguration)
    }

    getTallyConfiguration() {
        return this.tallyConfiguration.clone()
    }

    getDimmer() {
        return this.dimmer
    }

    // 10 is as dim as it goes: a light that is set to 0 looks broken
    setDimmer(dimmer: number) {
        const value = Math.round(Math.min(Math.max(Number.isFinite(dimmer) ? dimmer : 100, AppConfiguration.minDimmer), 100))
        if (value === this.dimmer) return
        this.dimmer = value
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.dimmer", this.dimmer)
    }
    static minDimmer = 10

    getLightsOff() {
        return this.lightsOff
    }

    setLightsOff(off: boolean) {
        if (off === this.lightsOff) return
        this.lightsOff = off
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.lightsOff", this.lightsOff)
    }

    setTallyConfiguration(configuration: DefaultTallyConfiguration) {
        this.tallyConfiguration = configuration.clone()
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.tallyconfig", this.tallyConfiguration)
    }

    setChannels(channels: Channel[]) {
        this.channels = channels
        this.emitter.emit('config.changed', this)
        this.emitter.emit('config.changed.channels', this.channels)
    }

    getChannels() {
        return this.channels
    }
    getChannelsAsJson() {
        return this.channels.map(channel => channel.toJson())
    }

    setTallies(tallies: Tally[]) {
        this.tallies = tallies
        this.emitter.emit('config.changed', this)
        this.emitter.emit('config.changed.tallies', this.tallies)
    }
    getTallies() {
        return this.tallies
    }

    setMixerSelection(mixerSelection: string) {
        this.mixerSelection = mixerSelection
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.mixer", mixerSelection)
        this.emitter.emit("config.changed.setup", this.getSetupState())
    }
    getMixerSelection() {
        return this.mixerSelection
    }

    setSetupCompleted(completed: boolean) {
        this.setupCompleted = completed
        this.emitter.emit("config.changed", this)
        this.emitter.emit("config.changed.setup", this.getSetupState())
    }
    isSetupCompleted() {
        return this.setupCompleted
    }

    // Saved, but not announced as "config.changed": nothing but the configuration file cares, and the mixer driver
    // would check its connection (and log a line) after every board check.
    setFirmwareInstall(record: object | null) {
        this.firmwareInstall = record || undefined
        this.emitter.emit("config.changed.firmwareInstall")
    }
    getFirmwareInstall() {
        return this.firmwareInstall
    }
    // the wizard is pushed on the user only while nothing has been configured
    isSetupNeeded() {
        return !this.setupCompleted && !this.mixerSelection
    }
    getSetupState() {
        return { completed: this.isSetupCompleted(), needed: this.isSetupNeeded() }
    }

    isDev() {
        return process.env.NODE_ENV !== 'production'
    }

    isTest() {
        return process.env.HUB_WITH_TEST === 'true'
    }

    getHttpPort() {
        return (typeof process.env.PORT === "string" && parseInt(process.env.PORT, 10)) || 3000
    }

    getTallyPort() {
        return this.tallyPort
    }

    getTallyHighlightTime() {
        return this.tallyHighlightTime
    }

    // the more keep alives you send the less likely it is that
    // the tally shows a wrong state, but you send more packages
    // over the network.
    getTallyKeepAlivesPerSecond() {
        return this.tallyKeepAlivesPerSecond
    }

    setTallyTimeoutDisconnected(timeout: number) {
        if (timeout < 1000) { throw new Error(`timeout too small: ${timeout}ms`) }
        this.tallyTimeoutDisconnected = timeout
    }

    getTallyTimeoutDisconnected() {
        return this.tallyTimeoutDisconnected
    }

    setTallyTimeoutMissing(timeout: number) {
        if (timeout < 1000) { throw new Error(`timeout too small: ${timeout}ms`) }
        this.tallyTimeoutMissing = timeout
    }

    getTallyTimeoutMissing() {
        return this.tallyTimeoutMissing
    }
}
