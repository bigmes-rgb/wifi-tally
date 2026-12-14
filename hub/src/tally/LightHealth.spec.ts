/**
 * @jest-environment node
 */
import LightHealth, { classify, signalWords, wifiWords } from './LightHealth'

// a health engine on a clock the test moves
const setUp = () => {
  let t = new Date(2026, 11, 6, 10, 42, 0).getTime()
  const health = new LightHealth(() => t)
  const at = (ms: number) => { t += ms }
  return { health, at }
}

let logged: string[] = []
beforeEach(() => { logged = []; jest.spyOn(console, "info").mockImplementation((m: string) => { logged.push(m) }) })
afterEach(() => { jest.restoreAllMocks() })

test("a light that restarts as if switched on, the moment it goes on air: power, and the advice says why", () => {
  const { health, at } = setUp()
  health.heard("Cam 2", false)
  // the switcher cuts to it: the hub sends red, the LEDs light up, the light says nothing more
  at(400); health.observe("Cam 2", true)
  at(3200); health.wentQuiet("Cam 2")
  expect(health.summary("Cam 2").incidents[0].cause).toBe("away")
  at(9000); health.heard("Cam 2", true)
  health.logged("Cam 2", "booted because of POWER_ON, 23456 bytes of memory free")
  const s = health.summary("Cam 2")
  expect(s.incidents[0]).toMatchObject({ cause: "power", lit: true, restartReason: "POWER_ON", summary: "Lost power at 10:42, just as it lit up" })
  expect(s.status).toBe("problem")
  expect(s.headline).toBe("Lost power at 10:42, just as it lit up")
  expect(s.advice).toContain("at least 2 A")
  expect(s.heap).toBe(23456)
  // and it is in the hub's log, for later
  expect(logged.some(l => l.includes("[health] Cam 2: Lost power at 10:42"))).toBe(true)
})

test("lost the Wi-Fi without restarting: the light's own Wi-Fi line says why", () => {
  const { health, at } = setUp()
  health.report("Cam 3", 5000, 24000, -81)
  health.heard("Cam 3", false)
  at(4000); health.wentQuiet("Cam 3")
  at(20000); health.heard("Cam 3", false)
  health.logged("Cam 3", "Got disconnected from Church. Reason BEACON_TIMEOUT")
  const i = health.summary("Cam 3").incidents[0]
  expect(i.cause).toBe("wifi")
  expect(i.summary).toBe("Lost the Wi-Fi at 10:42 for 24 s: the Wi-Fi signal faded")
  expect(i.advice).toContain("-81 dBm")
})

test("back without a restart or a Wi-Fi line: the network was busy or patchy; a blip of seconds raises nothing", () => {
  const { health, at } = setUp()
  health.heard("Cam 4", false)
  at(3500); health.wentQuiet("Cam 4")
  at(2500); health.heard("Cam 4", false)
  let s = health.summary("Cam 4")
  expect(s.incidents[0].cause).toBe("network")
  expect(s.incidents[0].summary).toBe("Its messages did not arrive for 6 s at 10:42")
  // listed, but no reason for an amber strip during a service
  expect(s.status).toBe("ok")
  expect(s.lastHour).toBe(0)

  at(60000)
  health.heard("Cam 4", false)
  at(3500); health.wentQuiet("Cam 4")
  at(16500); health.heard("Cam 4", false)
  s = health.summary("Cam 4")
  expect(s.incidents[0].summary).toBe("Its messages did not arrive for 20 s at 10:43")
  expect(s.status).toBe("watch")
  expect(s.kind).toBe("network")
})

test("a crash says so, and once is no reason to worry", () => {
  const { health, at } = setUp()
  health.heard("Cam 5", false)
  at(3500); health.wentQuiet("Cam 5")
  at(6000); health.heard("Cam 5", false)
  health.logged("Cam 5", "booted because of EXCEPTION_RESET, 21000 bytes of memory free")
  expect(health.summary("Cam 5").incidents[0]).toMatchObject({ cause: "crash", summary: "Its program crashed at 10:42 and restarted" })
})

test("a restart the hub asked for, or the USB tools caused, is no fault and is not counted", () => {
  const { health, at } = setUp()
  health.heard("Cam 6", false)
  health.expectRestart("Cam 6", "renamed")
  at(3500); health.wentQuiet("Cam 6")
  at(6000); health.heard("Cam 6", false)
  health.logged("Cam 6", "booted because of SOFTWARE_RESTART, 23000 bytes of memory free")
  let s = health.summary("Cam 6")
  expect(s.incidents[0]).toMatchObject({ cause: "asked", summary: "Restarted at 10:42, as asked (renamed)" })
  expect(s.status).toBe("ok")
  expect(s.lastHour).toBe(0)

  health.heard("Cam 7", false)
  health.usbActivity()
  at(3500); health.wentQuiet("Cam 7")
  at(5000); health.heard("Cam 7", false)
  health.logged("Cam 7", "booted because of EXTERNAL_RESET, 23000 bytes of memory free")
  s = health.summary("Cam 7")
  expect(s.incidents[0].cause).toBe("asked")
  expect(s.status).toBe("ok")
})

test("still away: it says since when, and how to tell power from Wi-Fi by looking at the light", () => {
  const { health, at } = setUp()
  health.heard("Cam 8", false)
  at(3500); health.wentQuiet("Cam 8")
  const i = health.summary("Cam 8").incidents[0]
  expect(i).toMatchObject({ cause: "away", summary: "Not heard from since 10:42" })
  expect(i.advice).toContain("a dark one has no power")
})

test("two drop-outs in an hour make it a problem; the signal and the memory are watched too", () => {
  const { health, at } = setUp()
  for (let n = 0; n < 2; n++) {
    health.heard("Cam 9", false)
    at(3500); health.wentQuiet("Cam 9")
    at(12000); health.heard("Cam 9", false)
    at(60000)
  }
  expect(health.summary("Cam 9").status).toBe("problem")
  expect(health.summary("Cam 9").headline).toContain("(2 times in the last hour)")
  // an hour later the light is fine again
  at(2 * 60 * 60 * 1000)
  expect(health.summary("Cam 9").status).toBe("ok")

  health.report("Far", 100, 24000, -82)
  expect(health.summary("Far")).toMatchObject({ status: "watch", headline: "Weak Wi-Fi signal (-82 dBm)", signal: "weak" })
  health.report("Low", 100, 4000, -55)
  expect(health.summary("Low")).toMatchObject({ status: "watch", signal: "excellent" })
  expect(health.summary("Low").headline).toContain("Low on memory")
})

test("a renamed light keeps its history; a removed one is forgotten", () => {
  const { health, at } = setUp()
  health.heard("Old", false)
  at(3500); health.wentQuiet("Old")
  health.rename("Old", "New")
  expect(health.summary("New").incidents[0].light).toBe("New")
  health.forget("New")
  expect(health.summary("New").incidents).toEqual([])
})

test("words for the signal and the Wi-Fi reasons", () => {
  expect(signalWords(-55)).toBe("excellent")
  expect(signalWords(-65)).toBe("good")
  expect(signalWords(-72)).toBe("fair")
  expect(signalWords(-80)).toBe("weak")
  expect(signalWords(0)).toBeUndefined()
  expect(wifiWords("NO_AP_FOUND")).toBe("it could not find the Wi-Fi")
  expect(wifiWords("4WAY_HANDSHAKE_TIMEOUT")).toContain("refused")
  expect(wifiWords("ASSOC_LEAVE")).toBe("the access point let it go")
  expect(wifiWords("SOMETHING_NEW")).toBe("it lost the Wi-Fi (something new)")
  // an older light reports its boot reason as a number: a restart nobody asked for reads as power
  expect(classify({ light: "x", at: 0, backAt: 5000, cause: "away", summary: "", restartReason: "0" }).cause).toBe("power")
})

test("when the hub's own network port fails, every light that went quiet then is no fault of its own", () => {
  const { health, at } = setUp()
  jest.spyOn(console, "warn").mockImplementation(() => {})
  health.heard("Cam 1", false)
  health.heard("Cam 2", false)
  at(500); health.hubDeaf()
  at(3000); health.wentQuiet("Cam 1"); health.wentQuiet("Cam 2")
  expect(health.summary("Cam 1").incidents[0]).toMatchObject({ cause: "hub", hubDeaf: true, summary: "Not heard since 10:42, when this computer's network dropped" })
  // the port opens again, the lights are back: nothing for the light to fix, nothing counted against it
  at(2000); health.hubListening()
  at(1000); health.heard("Cam 1", false)
  const s = health.summary("Cam 1")
  expect(s.incidents[0].summary).toBe("Not heard for 7 s at 10:42: this computer's network dropped, not the light")
  expect(s.incidents[0].advice).toBeUndefined()
  expect(s).toMatchObject({ status: "ok", lastHour: 0, headline: "Running well" })
  expect(logged.join("\n")).toMatch(/listens for the lights again/)
})

test("a light that goes quiet long after the hub's port was back is judged as before", () => {
  const { health, at } = setUp()
  jest.spyOn(console, "warn").mockImplementation(() => {})
  health.hubDeaf()
  at(2000); health.hubListening()
  at(60000); health.heard("Cam 1", false)
  at(4000); health.wentQuiet("Cam 1")
  expect(health.summary("Cam 1").incidents[0].cause).toBe("away")
})

// every light lost the Wi-Fi at the same moment: the access point went, as on 6 December at 12:26
const allLoseTheWifi = (health: LightHealth, at: (ms: number) => void, names: string[]) => {
  names.forEach(n => health.heard(n, false))
  at(3500); names.forEach(n => health.wentQuiet(n))
  at(4 * 60 * 1000); names.forEach(n => { health.heard(n, false); health.logged(n, "Got disconnected from Church. Reason NO_AP_FOUND") })
}

test("lights that all went at the same moment are told so: the access point, not the light, and no light is a problem for it", () => {
  const { health, at } = setUp()
  const names = ["Left", "Middle", "Booth", "Right", "People"]
  allLoseTheWifi(health, at, names)
  at(10 * 60 * 1000)
  allLoseTheWifi(health, at, names)
  const s = health.summary("Booth")
  expect(s.headline).toMatch(/^Lost the Wi-Fi at .* \(2 times in the last hour\)$/)
  expect(s.advice).toBe("All 5 lights went at the same moment, so it was not this light: look at the access point or the router (did it restart or lose power?).")
  expect(s.status).toBe("watch")
})

test("a light that keeps dropping on its own is still a problem", () => {
  const { health, at } = setUp()
  ;["Left", "Middle", "Booth"].forEach(n => health.heard(n, false))
  allLoseTheWifi(health, at, ["Booth"])
  at(10 * 60 * 1000)
  allLoseTheWifi(health, at, ["Booth"])
  expect(health.summary("Booth")).toMatchObject({ status: "problem", advice: "Look at the access point: is it busy, or set up for this light's network?" })
})

test("Clear: what happened stays listed, but no longer raises a warning; a new drop warns again", () => {
  const { health, at } = setUp()
  allLoseTheWifi(health, at, ["Booth"])
  expect(health.summary("Booth").status).toBe("watch")
  health.clear("Booth")
  expect(health.summary("Booth")).toMatchObject({ status: "ok", headline: "Running well", lastHour: 0 })
  expect(health.summary("Booth").incidents).toHaveLength(1)
  at(60 * 1000)
  allLoseTheWifi(health, at, ["Booth"])
  expect(health.summary("Booth").status).toBe("watch")
  // without a name: every light
  health.clear()
  expect(health.summary("Booth").status).toBe("ok")
})

test("each light keeps its signal of the last 10 minutes, oldest first, to watch it change as it is moved", () => {
  const { health, at } = setUp()
  health.report("Cam 1", 100, 24000, -80)
  at(10000); health.report("Cam 1", 110, 24000, 0) // no signal to tell: not a reading
  at(10000); health.report("Cam 1", 120, 24000, -72)
  at(10000); health.report("Cam 1", 130, 24000, -64)
  expect(health.summary("Cam 1").signalHistory).toEqual([-80, -72, -64])
  // ten minutes on, the first reading has gone
  at(10 * 60 * 1000 - 25000); health.report("Cam 1", 700, 24000, -60)
  expect(health.summary("Cam 1").signalHistory).toEqual([-72, -64, -60])
  // a light it has heard nothing from has none
  expect(health.summary("Cam 2").signalHistory).toEqual([])
})

test("a light under a Wi-Fi mode test says the mode in use and the one asked for; a report without them is the usual mode", () => {
  const { health } = setUp()
  health.report("Cam 1", 100, 24000, -80, { inUse: "g", wanted: "g" })
  expect(health.summary("Cam 1").wifiMode).toEqual({ inUse: "g", wanted: "g" })
  // it could not join in 802.11b and went back
  health.report("Cam 1", 110, 24000, -80, { inUse: "n", wanted: "b" })
  expect(health.summary("Cam 1").wifiMode).toEqual({ inUse: "n", wanted: "b" })
  health.report("Cam 1", 120, 24000, -80)
  expect(health.summary("Cam 1").wifiMode).toBeUndefined()
})
