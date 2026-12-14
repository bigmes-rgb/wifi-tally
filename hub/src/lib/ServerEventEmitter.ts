import { EventEmitter } from "events";
import Channel from "../domain/Channel";
import Log from "../domain/Log";
import Tally from "../domain/Tally";
import AtemConfiguration from "../mixer/atem/AtemConfiguration";
import MockConfiguration from "../mixer/mock/MockConfiguration";
import NullConfiguration from "../mixer/null/NullConfiguration";
import ObsConfiguration from "../mixer/obs/ObsConfiguration";
import RolandV8HDConfiguration from "../mixer/rolandV8HD/RolandV8HDConfiguration"
import RolandV60HDConfiguration from "../mixer/rolandV60HD/RolandV60HDConfiguration"
import TestConfiguration from "../mixer/test/TestConfiguration";
import VmixConfiguration from "../mixer/vmix/VmixConfiguration";
import type { WifiMode } from "../tally/CommandParser";
import { DefaultTallyConfiguration } from "../tally/TallyConfiguration";
import { AppConfiguration } from "./AppConfiguration";
import { ChannelList } from "./MixerCommunicator";
import { SetupStateType } from "./SocketEvents";

/* events that are send around on the server */

export interface EventHandlersDataMap {
    'config.changed': (configuration: AppConfiguration) => void
    'config.changed.atem': (atemConfiguration: AtemConfiguration) => void
    'config.changed.dimmer': (dimmer: number) => void
    'config.changed.lightsOff': (off: boolean) => void
    'config.changed.mock': (mockConfiguration: MockConfiguration) => void
    'config.changed.null': (nullConfiguration: NullConfiguration) => void
    'config.changed.obs': (obsConfiguration: ObsConfiguration) => void
    'config.changed.rolandV8HD': (rolandV8HDConfiguration: RolandV8HDConfiguration) => void
    'config.changed.rolandV60HD': (rolandV60HDConfiguration: RolandV60HDConfiguration) => void
    'config.changed.test': (testConfiguration: TestConfiguration) => void
    'config.changed.vmix': (vmixConfiguration: VmixConfiguration) => void
    'config.changed.tallyconfig': (tallyConfiguration: DefaultTallyConfiguration) => void
    'config.changed.setup': (setupState: SetupStateType) => void
    'config.changed.channels': (channels: Channel[]) => void
    'config.changed.tallies': (tallies: Tally[]) => void
    'config.changed.mixer': (mixerName: string) => void
    'config.changed.firmwareInstall': () => void
    'mixer.connected': () => void
    'mixer.disconnected': (problem: string | null) => void
    'program.changed': (data: {programs: ChannelList, previews: ChannelList}) => void
    'tally.created': (t: Tally) => void
    'tally.changed': (t: Tally|undefined) => void
    'tally.removed': (t: Tally) => void
    'tally.logged': (data: {tally: Tally, log: Log}) => void
    'tally.wifi': (data: {tallyName: string, saved: boolean}) => void
    'tally.renamed': (data: {tallyName: string, newName: string, saved: boolean}) => void
    'tally.wifimode': (data: {tallyName: string, mode: WifiMode, saved: boolean}) => void
    // a light's answer to the program the hub offered it over the network
    'tally.updated': (data: {tallyName: string, stamp: string, outcome: "saved" | "failed" | "done"}) => void
}

export type ServerEventName = keyof EventHandlersDataMap

interface ServerEventEmitter extends EventEmitter {
    emit<EventName extends keyof EventHandlersDataMap>(
        eventName: EventName,
        ...args: Parameters<EventHandlersDataMap[EventName]>
    ): boolean

    on<EventName extends keyof EventHandlersDataMap>(
        eventName: EventName,
        listener: EventHandlersDataMap[EventName]
    ): this
}

class ServerEventEmitter extends EventEmitter {}

export default ServerEventEmitter
