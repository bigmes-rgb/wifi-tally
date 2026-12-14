import { EventEmitter } from 'events'
import type { WifiMode } from './CommandParser'

// Why a light went away, worked out from what the hub saw and what the light said after it came back:
// - its boot line (tally/src/my-app.lua): "booted because of POWER_ON, …" means it restarted; the reason says whether
//   its power dropped, its program crashed, or it was asked to restart
// - its Wi-Fi line (tally/src/my-wifi.lua): "Got disconnected from …. Reason BEACON_TIMEOUT" means it lost the Wi-Fi
// - its health report every 10 s (tally/src/my-health.lua, from 0.9.37): uptime, free memory, Wi-Fi signal, and from
//   0.9.45 the Wi-Fi mode while one is under test
// - the hub's own view: when it last heard the light, whether the light was lit (on air, flashing) at that moment,
//   and whether the hub had just asked it to restart (rename, update, new Wi-Fi) or the USB tools were in use.
// The light cannot measure its supply voltage (the firmware has no ADC module), but a restart "as if switched on"
// that nobody asked for is what a power dip looks like, the more so when it happens as the LEDs light up.

export type IncidentCause = "power" | "crash" | "wifi" | "network" | "asked" | "away" | "hub"
export type HealthStatus = "ok" | "watch" | "problem"

export type Incident = {
  light: string
  // last heard, before it went quiet
  at: number
  // heard again; undefined while it is still away
  backAt?: number
  cause: IncidentCause
  // one line for a person: what happened, in their words
  summary: string
  advice?: string
  // the clues, kept for the page
  restartReason?: string
  wifiReason?: string
  lit?: boolean
  asked?: string
  // the hub itself stopped hearing every light then (its network port failed): not this light's doing
  hubDeaf?: boolean
}

export type LightHealthSummary = {
  light: string
  status: HealthStatus
  // what the headline is about, for its icon
  kind?: IncidentCause | "signal" | "memory"
  // the one line the dock and the cards show; "Running well" when there is nothing to say
  headline: string
  advice?: string
  rssi?: number
  signal?: "excellent" | "good" | "fair" | "weak"
  // its signal in its reports of the last 10 minutes, oldest first (one every 10 s): to see it change while the light
  // or the access point is moved
  signalHistory?: number[]
  // while a Wi-Fi mode is under test (tally/src/my-wifi-mode.lua): the one in use and the one asked for; in use is n
  // when the light could not join in the one asked for and went back until it restarts. Undefined: the usual mode.
  wifiMode?: { inUse: WifiMode, wanted: WifiMode }
  uptime?: number
  heap?: number
  // since the hub started, newest first, at most 20
  incidents: Incident[]
  // in the last hour, not counting the restarts the hub asked for nor network blips under 10 s
  lastHour: number
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
// how far back a light's signal readings go
export const SIGNAL_SPAN = 10 * MINUTE

export const signalWords = (rssi?: number): LightHealthSummary["signal"] => {
  if (rssi === undefined || rssi === 0) return undefined
  if (rssi >= -60) return "excellent"
  if (rssi >= -67) return "good"
  if (rssi >= -75) return "fair"
  return "weak"
}

const clock = (t: number) => {
  const d = new Date(t)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}
const seconds = (ms: number) => ms < 90000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.round(ms / MINUTE)} min`

// the light's Wi-Fi reasons (NodeMCU's wifi.eventmon.reason), in a person's words
export function wifiWords(reason: string): string {
  if (reason === "BEACON_TIMEOUT") return "the Wi-Fi signal faded"
  if (reason === "NO_AP_FOUND") return "it could not find the Wi-Fi"
  if (reason === "ASSOC_TOOMANY") return "the access point had too many devices"
  if (/AUTH_FAIL|HANDSHAKE|802_1X|MIC_FAILURE|NOT_AUTHED/.test(reason)) return "the Wi-Fi refused it (password, or a busy access point)"
  if (/LEAVE|EXPIRE|NOT_ASSOCED/.test(reason)) return "the access point let it go"
  return `it lost the Wi-Fi (${reason.toLowerCase().replace(/_/g, " ")})`
}

// one incident, read from its clues
export function classify(i: Incident, rssi?: number): Pick<Incident, "cause" | "summary" | "advice"> {
  const when = clock(i.at)
  const away = i.backAt === undefined
  const gone = i.backAt !== undefined ? seconds(i.backAt - i.at) : undefined
  if (i.asked) {
    return { cause: "asked", summary: `Restarted at ${when}, as asked (${i.asked})` }
  }
  if (i.hubDeaf) {
    return {
      cause: "hub",
      summary: away
        ? `Not heard since ${when}, when this computer's network dropped`
        : `Not heard for ${gone} at ${when}: this computer's network dropped, not the light`,
    }
  }
  if (i.restartReason) {
    const r = i.restartReason
    if (r === "SOFTWARE_RESTART" || r.startsWith("loading the program")) {
      return { cause: "asked", summary: `Restarted at ${when} by its own program (a setting or a new program)` }
    }
    if (/WATCHDOG|EXCEPTION/.test(r)) {
      return { cause: "crash", summary: `Its program crashed at ${when} and restarted`, advice: "Once is no worry. If it repeats, install the light again over USB (Build a light)." }
    }
    // POWER_ON, EXTERNAL_RESET, or a number from an older light: it started as if switched on
    return i.lit
      ? { cause: "power", summary: `Lost power at ${when}, just as it lit up`, advice: "Its LEDs draw the most current when they light up, and the power gave way. Use an adapter of at least 2 A, a short thick cable that sits firmly, or lower its brightness." }
      : { cause: "power", summary: `Lost power at ${when} and restarted`, advice: "Check its power: the plug and the cable sit firmly, the adapter gives at least 2 A, a battery pack is not running low." }
  }
  if (i.wifiReason) {
    const faded = i.wifiReason === "BEACON_TIMEOUT"
    return {
      cause: "wifi",
      summary: `Lost the Wi-Fi at ${when}${gone ? ` for ${gone}` : ""}: ${wifiWords(i.wifiReason)}`,
      advice: faded
        ? `Move it closer to the access point, or out from behind metal and people${rssi ? ` (its signal: ${rssi} dBm)` : ""}.`
        : "Look at the access point: is it busy, or set up for this light's network?",
    }
  }
  if (away) {
    return { cause: "away", summary: `Not heard from since ${when}`, advice: "A light with power shows that it is looking for the hub; a dark one has no power." }
  }
  return {
    cause: "network",
    summary: `Its messages did not arrive for ${gone} at ${when}`,
    advice: "It kept running and kept its Wi-Fi, so the network was busy or patchy. If several lights do this at once, look at the access point.",
  }
}

type Light = {
  lastHeard?: number
  lastLitAt?: number
  rssi?: number
  // the signal in its recent reports, oldest first: [when, dBm]
  signals: [number, number][]
  wifiMode?: { inUse: WifiMode, wanted: WifiMode }
  uptime?: number
  heap?: number
  expect?: { why: string, until: number }
  // its warnings were cleared then: what happened before stays in its history, but no longer raises anything
  clearedAt?: number
  incidents: Incident[]
}

// Emits 'change' when something about a light's health changed.
export default class LightHealth extends EventEmitter {
  private lights = new Map<string, Light>()
  private usbUntil = 0
  // the last time the hub heard no light at all (its port failed and opened again); to: undefined while it lasts
  private deaf?: { from: number, to?: number }

  constructor(private now: () => number = Date.now) {
    super()
  }

  private light(name: string): Light {
    let l = this.lights.get(name)
    if (!l) { l = { incidents: [], signals: [] }; this.lights.set(name, l) }
    return l
  }

  private open(l: Light) {
    const i = l.incidents[0]
    return i && i.backAt === undefined ? i : undefined
  }
  // the incident a late clue belongs to: one still open, or one that ended a moment ago
  private recent(l: Light) {
    const i = l.incidents[0]
    return i && (i.backAt === undefined || this.now() - i.backAt < 45000) ? i : undefined
  }

  private update(name: string, l: Light, i: Incident, log = false) {
    Object.assign(i, classify(i, l.rssi))
    if (log) console.info(`[health] ${name}: ${i.summary}.${i.advice ? " " + i.advice : ""}`)
    this.emit('change')
  }

  // the light said something (tally-ho, log, answer): it is here. lit: it shows on air or a flash right now.
  heard(name: string, lit: boolean) {
    const l = this.light(name)
    const t = this.now()
    l.lastHeard = t
    if (lit) l.lastLitAt = t
    const i = this.open(l)
    if (i) {
      i.backAt = t
      this.update(name, l, i)
      // the light says why right after it is back (its buffered boot or Wi-Fi line): the hub's log waits for that,
      // and writes "its messages did not arrive" only when no such line came
      const timer = setTimeout(() => { if (!i.restartReason && !i.wifiReason) this.update(name, l, i, true) }, 10000)
      timer.unref?.()
    }
  }

  // every half second for each light: is it lit now? A light that dies the moment it lights up says nothing more.
  observe(name: string, lit: boolean) {
    if (lit) this.light(name).lastLitAt = this.now()
  }

  // the hub has not heard it for a while: it went away
  wentQuiet(name: string) {
    const l = this.light(name)
    if (this.open(l) || l.lastHeard === undefined) return
    const at = l.lastHeard
    const asked = l.expect && l.expect.until >= at ? l.expect.why : undefined
    const lit = l.lastLitAt !== undefined && l.lastLitAt >= at - 3000
    // quiet since just before the hub's own port failed: the hub stopped listening, the light did nothing wrong
    const d = this.deaf
    const hubDeaf = d && at >= d.from - 5000 && (d.to === undefined || at <= d.to) ? true : undefined
    const i: Incident = { light: name, at, cause: "away", summary: "", lit, asked, hubDeaf }
    l.incidents.unshift(i)
    l.incidents.splice(20)
    this.update(name, l, i)
  }

  // a line from the light's log: its boot line and its Wi-Fi line tell what happened
  logged(name: string, message: string) {
    const l = this.light(name)
    const boot = message.match(/^booted because of ([^,]+),\s*(\d+) bytes/)
    if (boot) {
      l.heap = Number(boot[2])
      const i = this.recent(l)
      if (i && !i.restartReason) {
        // a restart the USB tools did (Install now, Watch what the light says) is no power problem
        i.restartReason = boot[1]
        if (!i.asked && this.now() < this.usbUntil && /POWER_ON|EXTERNAL_RESET|^\d+$/.test(boot[1])) i.asked = "the USB tools were in use"
        this.update(name, l, i, true)
      }
      return
    }
    const wifi = message.match(/^Got disconnected from .*\. Reason (\S+)/)
    if (wifi) {
      const i = this.recent(l)
      if (i && !i.wifiReason) { i.wifiReason = wifi[1]; this.update(name, l, i, true) }
    }
  }

  // the light's report every 10 s (my-health.lua): its signal, memory and how long it has run. Whether it restarted
  // comes from its boot line, which it always sends; the report adds the signal for the page and the advice.
  report(name: string, uptime: number, heap: number, rssi: number, wifiMode?: { inUse: WifiMode, wanted: WifiMode }) {
    const l = this.light(name)
    l.uptime = uptime
    l.heap = heap
    l.wifiMode = wifiMode
    l.rssi = rssi === 0 ? undefined : rssi
    const t = this.now()
    if (l.rssi !== undefined) l.signals.push([t, l.rssi])
    while (l.signals.length > 0 && t - l.signals[0][0] > SIGNAL_SPAN) l.signals.shift()
    this.emit('change')
  }

  // the hub is about to restart this light (rename, update, new Wi-Fi): a restart in the next minutes is no fault
  expectRestart(name: string, why: string, ms = 3 * MINUTE) {
    this.light(name).expect = { why, until: this.now() + ms }
  }

  // the hub's port to the lights failed: from now it hears none of them until the port is open again
  hubDeaf() {
    if (this.deaf && this.deaf.to === undefined) return
    this.deaf = { from: this.now() }
    console.warn(`[health] The hub stopped hearing the lights at ${clock(this.deaf.from)}: this computer's network connection dropped.`)
  }

  hubListening() {
    if (!this.deaf || this.deaf.to !== undefined) return
    this.deaf.to = this.now()
    console.info(`[health] The hub listens for the lights again (it could not from ${clock(this.deaf.from)}).`)
  }

  // someone used the USB tools (they restart the board they talk to)
  usbActivity(ms = 3 * MINUTE) {
    this.usbUntil = this.now() + ms
  }

  // "Clear" on a card or the Health page: the light is fine now, stop warning about what already happened.
  // Without a name: every light.
  clear(name?: string) {
    const t = this.now()
    if (name !== undefined) this.light(name).clearedAt = t
    else this.lights.forEach(l => { l.clearedAt = t })
    console.info(`[health] Warnings cleared for ${name ?? "every light"}.`)
    this.emit('change')
  }

  // how many other lights went away within 15 s of this incident: lights that go together share the cause
  private together(name: string, i: Incident) {
    let n = 0
    this.lights.forEach((o, other) => {
      if (other !== name && o.incidents.some(j => j.cause !== "asked" && j.cause !== "hub" && Math.abs(j.at - i.at) < 15000)) n++
    })
    return n
  }

  // three or more lights at once, or every light there is: the access point, the router or a shared power strip
  private shared(name: string, i: Incident) {
    const others = this.together(name, i)
    return others >= 2 || (others >= 1 && others + 1 === this.lights.size) ? others + 1 : 0
  }

  forget(name: string) {
    if (this.lights.delete(name)) this.emit('change')
  }

  rename(from: string, to: string) {
    const l = this.lights.get(from)
    if (!l) return
    this.lights.delete(from)
    l.incidents.forEach(i => { i.light = to })
    this.lights.set(to, l)
    this.emit('change')
  }

  summary(name: string): LightHealthSummary {
    const l = this.light(name)
    const t = this.now()
    // a restart the hub asked for, or the hub's own network dropping, is no fault of the light; a network blip of a
    // few seconds stays in the list but raises nothing; nor does anything from before its warnings were cleared
    const faults = l.incidents.filter(i => i.cause !== "asked" && i.cause !== "hub" && !(i.cause === "network" && i.backAt !== undefined && i.backAt - i.at < 10000) && !(l.clearedAt !== undefined && i.at <= l.clearedAt))
    const recent = faults.filter(i => t - i.at < HOUR)
    const lastHour = recent.length
    // what went for several lights at once is no fault of this one: it is watched, never this light's problem
    const own = recent.filter(i => !this.shared(name, i))
    const signal = signalWords(l.rssi)
    const serious = own.find(i => (i.cause === "power" || i.cause === "crash") && t - i.at < 30 * MINUTE)
    let status: HealthStatus = "ok"
    if (own.length >= 2 || serious) status = "problem"
    else if (lastHour >= 1 || signal === "weak" || (l.heap !== undefined && l.heap < 6000)) status = "watch"
    const latest = recent[0]
    let headline = "Running well"
    let advice: string | undefined
    let kind: LightHealthSummary["kind"]
    if (latest) {
      headline = lastHour > 1 ? `${latest.summary} (${lastHour} times in the last hour)` : latest.summary
      const together = this.shared(name, latest)
      advice = together
        ? `${together === this.lights.size ? `All ${together}` : together} lights went at the same moment, so it was not this light: ${latest.cause === "power" ? "look at the power they share (a strip or a circuit)" : "look at the access point or the router (did it restart or lose power?)"}.`
        : latest.advice
      kind = latest.cause
    } else if (signal === "weak") {
      headline = `Weak Wi-Fi signal (${l.rssi} dBm)`
      advice = "Move it closer to the access point, or out from behind metal and people."
      kind = "signal"
    } else if (l.heap !== undefined && l.heap < 6000) {
      headline = `Low on memory (${l.heap} bytes free)`
      advice = "Install the light again over USB (Build a light) so its program runs from the flash."
      kind = "memory"
    }
    const signalHistory = l.signals.filter(([at]) => t - at <= SIGNAL_SPAN).map(([, dbm]) => dbm)
    return { light: name, status, kind, headline, advice, rssi: l.rssi, signal, signalHistory, wifiMode: l.wifiMode, uptime: l.uptime, heap: l.heap, incidents: l.incidents.slice(), lastHour }
  }

  all(names: string[]): LightHealthSummary[] {
    return names.map(n => this.summary(n))
  }
}
