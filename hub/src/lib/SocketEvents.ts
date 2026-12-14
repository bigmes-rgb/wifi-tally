import { LightHealthSummary } from '../tally/LightHealth'
import { AppUpdateState } from './AppUpdate'
import { AtemConfigurationSaveType } from "../mixer/atem/AtemConfiguration";
import { MockConfigurationSaveType } from "../mixer/mock/MockConfiguration";
import { ObsConfigurationSaveType } from "../mixer/obs/ObsConfiguration";
import { RolandV8HDConfigurationSaveType } from "../mixer/rolandV8HD/RolandV8HDConfiguration";
import { RolandV60HDConfigurationSaveType } from "../mixer/rolandV60HD/RolandV60HDConfiguration";
import { VmixConfigurationSaveType } from "../mixer/vmix/VmixConfiguration";
import { ChannelList } from "./MixerCommunicator";
import { TallyObjectType, TallyType, WebTallyObjectType } from "../domain/Tally";
import { ChannelSaveObject } from "../domain/Channel";
import { LogObjectType } from "../domain/Log";
import { TestConfigurationSaveType } from "../mixer/test/TestConfiguration";
import { StateCommand } from "../tally/CommandCreator";
import { TallyConfigurationObjectType } from "../tally/TallyConfiguration";
import { TallyDeviceObjectType } from "../flasher/TallyDevice";
import { FirmwareJob, TallyProgramProgressType, TallySettingsIniProgressType, WiringTestState } from "../flasher/NodeMcuConnector";
import { HardwareProfile, Rgb } from "../flasher/HardwareProfile";
import { HubInfoType, OtherHubType } from "./HubInfo";
import type { WifiMode } from "../tally/CommandParser";

export type SetupStateType = { completed: boolean, needed: boolean }

// events the server sends to the client
export interface ServerSentEvents {
    'tally.state': (data: {tallies: TallyObjectType[]}) => void
    'tally.log': (data: {tallyId: string, log: LogObjectType}) => void
    'tally.log.state': (data: {tallyId: string, logs: LogObjectType[]}[]) => void
    'webTally.state': (data: {tally: WebTallyObjectType, command: StateCommand}) => void
    'webTally.invalid': (tallyName: string) => void
    // the director renamed this phone: the page follows it to its new name
    'webTally.renamed': (data: { from: string, to: string }) => void
    // a phone that scanned the code: its name was taken (problem says why), or it is a tally light now
    'tally.join.result': (result: { name: string, ok: boolean, problem?: string }) => void

    'mixer.state': (data: {isConnected: boolean, problem?: string | null}) => void
    'program.state': (data: {programs: ChannelList, previews: ChannelList}) => void
    'channel.state': (data: {channels: ChannelSaveObject[]}) => void

    'config.state.atem': (atemConfiguration: AtemConfigurationSaveType) => void
    'tallies.wifi.sent': (result: { sentTo: string[], problem?: string }) => void
    'tallies.wifi.answer': (answer: { tallyName: string, saved: boolean }) => void
    // a rename over the network: "sent" (the light has not answered yet), "saved", "failed", or what is wrong with the name
    'tally.rename.result': (result: { tallyName: string, newName: string, outcome: "sent" | "saved" | "failed", problem?: string }) => void
    // a Wi-Fi mode sent to a light: "sent" (no answer yet), "saved" (it restarts into it), or "failed" and why
    'tally.wifimode.result': (result: { tallyName: string, mode: WifiMode, outcome: "sent" | "saved" | "failed", problem?: string }) => void
    'config.state.mock': (mockConfiguration: MockConfigurationSaveType) => void
    'config.state.obs': (obsConfiguration: ObsConfigurationSaveType) => void
    'config.state.rolandV8HD': (rolandV8HDConfiguration: RolandV8HDConfigurationSaveType) => void
    'config.state.rolandV60HD': (rolandV60HDConfiguration: RolandV60HDConfigurationSaveType) => void
    'config.state.vmix': (vmixConfiguration: VmixConfigurationSaveType) => void
    'config.state.tallyconfig': (defaultTallyConfiguration: TallyConfigurationObjectType) => void
    // brightness of every light at once, in percent
    'config.state.dimmer': (dimmer: number) => void
    'config.state.lightsOff': (off: boolean) => void
    'config.state.mixer': (data: {mixerName: string, allowedMixers: string[]}) => void
    'config.state.setup': (data: SetupStateType) => void
    'hub.info': (info: HubInfoType) => void
    // other ACC Tally hubs heard on the network; lights go missing with more than one
    'hub.others': (others: OtherHubType[]) => void
    // the desktop app updating itself (lib/AppUpdate.ts)
    'app.update': (state: AppUpdateState) => void
    // each light's health: why it went away, its signal (tally/LightHealth.ts)
    'health.state': (lights: LightHealthSummary[]) => void
    // "Update lights": who was told to fetch the program, and each light's answer
    'tallies.update.sent': (data: { sentTo: string[], needUsb: string[] }) => void
    'tallies.update.answer': (data: { tallyName: string, stamp: string, outcome: "saved" | "failed" | "done" }) => void

    'flasher.device': (tallyDevice: TallyDeviceObjectType) => void
    // what a light prints over USB while it joins the Wi-Fi (step 5 of Build a light)
    'flasher.watch.text': (text: string) => void
    'flasher.watch.end': () => void
    'flasher.light.watch.text': (text: string) => void
    'flasher.light.watch.end': () => void
    // the chip's own start-up message while someone presses RST (74880 baud)
    'flasher.bootmessage.text': (text: string) => void
    'flasher.bootmessage.end': () => void
    'flasher.settingsIni.progress': (state: TallySettingsIniProgressType) => void
    'flasher.program.progress': (state: TallyProgramProgressType) => void
    'flasher.wiring.state': (state: WiringTestState) => void
    // the firmware install the hub runs or ran last, to every page, at every step (null: none since it started)
    'flasher.firmware.job': (job: FirmwareJob | null) => void
}

// events the client sends to the server
export interface ClientSentEvents {
    'events.mixer.subscribe': () => void
    'events.mixer.unsubscribe': () => void
    'events.program.subscribe': () => void
    'events.program.unsubscribe': () => void
    'events.config.subscribe': () => void
    'events.config.unsubscribe': () => void
    'events.tally.subscribe': () => void
    'events.tally.unsubscribe': () => void
    'events.channel.subscribe': () => void
    'events.channel.unsubscribe': () => void
    'events.tallyLog.subscribe': () => void
    'events.tallyLog.unsubscribe': () => void
    'events.webTally.subscribe': (tallyName: string) =>  void
    'events.webTally.unsubscribe': (tallyName: string) =>  void

    'tally.patch': (tallyName: string, tallyType: TallyType, channelId: string|null) => void
    // ms: how long the light flashes; the hub's default (one second) when left out
    'tally.highlight': (tallyName: string, tallyType: TallyType, ms?: number) => void
    'tally.remove': (tallyName: string, tallyType: TallyType) => void
    'tally.create': (tallyName: string, channelId?: string) => void
    // a phone joins as a tally light (pages/JoinPage.tsx); answered with tally.join.result
    'tally.join': (name: string, channelId?: string) => void
    'tally.settings': (tallyName: string, tallyType: TallyType, settings: TallyConfigurationObjectType) => void

    'config.change.atem': (atemConfiguration: AtemConfigurationSaveType, newMixer?: "atem") => void
    'config.change.mock': (mockConfiguration: MockConfigurationSaveType, newMixer?: "mock") => void
    'config.change.null': (newMixer?: "null") => void
    'config.change.test': (testConfiguration: TestConfigurationSaveType, newMixer?: "test") => void
    'config.change.obs': (obsConfiguration: ObsConfigurationSaveType, newMixer?: "obs") => void
    'config.change.rolandV8HD': (rolandV8HDConfiguration: RolandV8HDConfigurationSaveType, newMixer?: "rolandV8HD") => void
    'config.change.rolandV60HD': (rolandV60HDConfiguration: RolandV60HDConfigurationSaveType, newMixer?: "rolandV60HD") => void
    'config.change.vmix': (vmixConfiguration: VmixConfigurationSaveType, newMixer?: "vmix") => void
    'config.change.tallyconfig': (configuration: TallyConfigurationObjectType) => void
    'config.change.dimmer': (dimmer: number) => void
    // every light dark, or back on
    'config.change.lightsOff': (off: boolean) => void
    'config.change.setup': (completed: boolean) => void
    'hub.info.get': () => void
    'hub.others.get': () => void
    'app.update.get': () => void
    'health.get': () => void
    // "Clear": stop warning about what already happened to a light; without a name, every light
    'health.clear': (name?: string) => void
    // restart into the downloaded version, or look for a new one now (the version badge in the page header)
    'app.update.install': () => void
    'app.update.check': () => void
    'tallies.update.send': () => void

    // listenMs: how long to listen to a board that does not answer (the hub listens longer right after an install)
    // newBoard: another board was plugged in, so the install on the last one says nothing about this one
    'flasher.device.get': (options?: { listenMs?: number, path?: string, newBoard?: boolean }) => void
    'tallies.wifi.send': (ssid: string, password: string) => void
    // a light (udp, the default) renames over the network and restarts; a phone (web) takes the name at once
    'tally.rename': (tallyName: string, newName: string, tallyType?: TallyType) => void
    // the Wi-Fi mode a light joins in: b or g to test their range, n for the usual one (tally/src/my-wifi-mode.lua)
    'tally.wifimode': (tallyName: string, mode: WifiMode) => void
    'flasher.watch.start': (path: string) => void
    'flasher.watch.stop': () => void
    'flasher.light.watch.start': (path: string) => void
    'flasher.light.watch.stop': () => void
    'flasher.bootmessage.start': (path: string) => void
    'flasher.settingsIni': (path: string, settingsIniString: string) => void
    'flasher.program': (path: string) => void
    'flasher.firmware': (path: string) => void
    'flasher.firmware.job.get': () => void
    // the operator pressed Done: the board was restarted by hand (RST, or unplugged and plugged back in)
    'flasher.firmware.restarted': () => void
    'flasher.wiring.start': (path: string, profile: HardwareProfile) => void
    'flasher.wiring.show': (profile: HardwareProfile, operator: Rgb, stage: Rgb) => void
    'flasher.wiring.stop': () => void
}

export interface ServerSideSocket {
    id: string
    
    emit<EventName extends keyof ServerSentEvents>(
        event: EventName,
        ...args: Parameters<ServerSentEvents[EventName]>
    ): boolean

    on<EventName extends keyof ClientSentEvents>(
        event: EventName,
        listener: ClientSentEvents[EventName]
    ): this
    on(event: "disconnect", listener: (reason?: string) => void) // @TODO: shouldn't this be defined in the parent?

    off<EventName extends keyof ClientSentEvents>(
        event: EventName,
        listener: ClientSentEvents[EventName]
    ): this
}

export interface ClientSideSocket {
    connected: boolean

    emit<EventName extends keyof ClientSentEvents>(
        event: EventName,
        ...args: Parameters<ClientSentEvents[EventName]>
    ): any

    on<EventName extends keyof ServerSentEvents>(
        event: EventName,
        listener: ServerSentEvents[EventName]
    ): any
    on(event: "disconnect", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "connect", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "connect_error", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "connect_timeout", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "disconnected", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "reconnect", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "reconnecting", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "reconnect_error", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?
    on(event: "reconnect_failed", listener: () => void) : any // @TODO: shouldn't this be defined in the parent?

    off<EventName extends keyof ServerSentEvents>(
        event: EventName,
        listener: ServerSentEvents[EventName]
    ): any
}