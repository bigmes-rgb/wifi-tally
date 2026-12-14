import React from 'react'
import '@testing-library/jest-dom'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DockPage, { dockTheme, tileState } from './DockPage'
import { WALK_FLASH_MS } from '../components/PreServiceCheck'
import { socket } from '../hooks/useSocket'
import { ConnectionState, UdpTally, WebTally } from '../domain/Tally'

const server = socket as any

const light = (name: string, channelId?: string, state = ConnectionState.CONNECTED) =>
  ({ name, type: "udp", channelId, address: "192.168.1.20", port: 7411, state, program: "abc" })
const open = () => render(<MemoryRouter><DockPage /></MemoryRouter>)
const hubSays = (mixer = true) => act(() => {
  server.emitServerEvent('mixer.state', { isConnected: mixer, problem: mixer ? null : "No Roland V-8HD found on USB." })
  server.emitServerEvent('channel.state', { channels: [{ id: "1", name: "Wide" }, { id: "2" }, { id: "3" }] })
  server.emitServerEvent('hub.others', [])
  server.emitServerEvent('hub.info', { hostname: "BOOTH", addresses: ["192.168.1.5"], tallyPort: 7411, programStamp: "abc" })
  server.emitServerEvent('config.state.dimmer', 100)
  server.emitServerEvent('program.state', { programs: ["2"], previews: ["1"] })
})
const lights = (...tallies: any[]) => act(() => { server.emitServerEvent('tally.state', { tallies }) })

beforeEach(() => { server.connected = true })
afterEach(() => { server.cleanUp(); server.connected = false })

test("one row per light in the switcher's order, coloured by what the light shows; a click flashes it", () => {
  const flashed: any[] = []
  server.onServerEvent('tally.highlight', (...args: any[]) => flashed.push(args))
  open()
  hubSays()
  lights(light("Cam 3", "3"), light("Cam 1", "1"), light("Cam 2", "2"), light("Spare"), light("Gone", "3", ConnectionState.DISCONNECTED))
  const list = screen.getByTestId("dock-list")
  const names = Array.from(list.querySelectorAll("[data-testid^=dock-]")).map(el => el.getAttribute("data-testid"))
  expect(names).toEqual(["dock-Cam 1", "dock-Cam 2", "dock-Cam 3", "dock-Gone", "dock-Spare"])
  expect(screen.getByTestId("dock-Cam 1").getAttribute("data-state")).toBe("preview")
  expect(screen.getByTestId("dock-Cam 2").getAttribute("data-state")).toBe("program")
  expect(screen.getByTestId("dock-Cam 3").getAttribute("data-state")).toBe("idle")
  expect(screen.getByTestId("dock-Spare").getAttribute("data-state")).toBe("unpatched")
  expect(screen.getByTestId("dock-Gone").getAttribute("data-state")).toBe("offline")
  expect(screen.getByTestId("dock-Cam 1").textContent).toContain("Wide")
  expect(screen.getByTestId("dock-Gone").textContent).toContain("offline")
  fireEvent.click(screen.getByTestId("dock-Cam 2"))
  expect(flashed).toEqual([["Cam 2", "udp", WALK_FLASH_MS]])
  // one light off: the strip says so, and opens the pre-service check
  expect(screen.getByTestId("dock-strip").textContent).toContain("1 of 4 lights not online")
  fireEvent.click(screen.getByTestId("dock-strip"))
  expect(screen.getByTestId("precheck-dialog")).toBeInTheDocument()
})

test("nothing to say when all is well; the switcher off is said and shown on every row", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Cam 2", "2"))
  expect(screen.queryByTestId("dock-strip")).toBeNull()
  act(() => {
    server.emitServerEvent('mixer.state', { isConnected: false, problem: "No Roland V-8HD found on USB." })
    server.emitServerEvent('program.state', { programs: null, previews: null })
  })
  expect(screen.getByTestId("dock-strip").textContent).toContain("Switcher not connected")
  expect(screen.getByTestId("dock-strip").getAttribute("data-status")).toBe("fail")
  expect(screen.getByTestId("dock-Cam 1").getAttribute("data-state")).toBe("unknown")
  // said once, at the top: not again on every row, where it would crowd out the lights' names
  expect(screen.getByTestId("dock-Cam 1").textContent).not.toContain("no switcher")
})

test("a hub that is gone is the first thing the strip says", () => {
  server.connected = false
  open()
  hubSays()
  lights(light("Cam 1", "1"))
  expect(screen.getByTestId("dock-hub").getAttribute("data-connected")).toBe("false")
  expect(screen.getByTestId("dock-strip").textContent).toContain("Hub disconnected")
})

test("before the hub has said which lights there are, the dock does not claim there are none", () => {
  server.connected = false
  open()
  expect(screen.getByTestId("dock-strip").textContent).toContain("Hub disconnected")
  expect(screen.queryByTestId("dock-empty")).toBeNull()
  // the hub says: none yet
  lights()
  expect(screen.getByTestId("dock-empty").textContent).toContain("Build one in the hub")
})

test("tile states, from the light and the switcher", () => {
  const on = new UdpTally("a", "1", "192.168.1.2", 7411, ConnectionState.CONNECTED)
  expect(tileState(on, ["1"], [])).toBe("program")
  expect(tileState(on, ["2"], ["1"])).toBe("preview")
  expect(tileState(on, ["2"], ["2"])).toBe("idle")
  expect(tileState(on, null, null)).toBe("unknown")
  expect(tileState(new UdpTally("b", "1", "192.168.1.2", 7411, ConnectionState.MISSING), ["1"], [])).toBe("missing")
  expect(tileState(new UdpTally("c", "1", "192.168.1.2", 7411, ConnectionState.DISCONNECTED), ["1"], [])).toBe("offline")
  expect(tileState(new UdpTally("d", undefined, "192.168.1.2", 7411, ConnectionState.CONNECTED), ["1"], [])).toBe("unpatched")
  expect(tileState(new WebTally("phone", "1", [{ address: "1.2.3.4" }]), ["1"], [])).toBe("program")
})

test("each row's menu: flash, move to another input, rename, log; remove only once the light is off the network", () => {
  const flashed: any[] = []
  const patched: any[] = []
  const removed: any[] = []
  server.onServerEvent('tally.highlight', (...args: any[]) => flashed.push(args))
  server.onServerEvent('tally.patch', (...args: any[]) => patched.push(args))
  server.onServerEvent('tally.remove', (...args: any[]) => removed.push(args))
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Gone", "3", ConnectionState.DISCONNECTED))

  // the ⋮ opens the menu and does not flash the light
  fireEvent.click(screen.getByTestId("dockmenu-open-Cam 1"))
  expect(flashed).toEqual([])
  expect(screen.getByTestId("dockmenu-head").textContent).toContain("Cam 1")
  expect(screen.getByTestId("dockmenu-head").textContent).toContain("On preview · Wide")
  expect(screen.queryByTestId("dockmenu-remove")).toBeNull()
  fireEvent.click(screen.getByTestId("dockmenu-flash"))
  expect(flashed).toEqual([["Cam 1", "udp", WALK_FLASH_MS]])

  // the input list opens in place of the menu, the current one ticked
  fireEvent.click(screen.getByTestId("dockmenu-open-Cam 1"))
  fireEvent.click(screen.getByTestId("dockmenu-input"))
  expect(screen.getByTestId("dockmenu-channel-1").getAttribute("class")).toContain("selected")
  fireEvent.click(screen.getByTestId("dockmenu-channel-3"))
  expect(patched).toEqual([["Cam 1", "udp", "3"]])

  // rename opens the same dialog as the card on the full page
  fireEvent.click(screen.getByTestId("dockmenu-open-Cam 1"))
  fireEvent.click(screen.getByTestId("dockmenu-rename"))
  expect(screen.getByTestId("tally-Cam 1-rename-name")).toBeInTheDocument()
  fireEvent.click(screen.getByTestId("tally-Cam 1-rename-close"))

  // the log fills the dock
  fireEvent.click(screen.getByTestId("dockmenu-open-Cam 1"))
  fireEvent.click(screen.getByTestId("dockmenu-log"))
  expect(screen.getByTestId("dock-log").textContent).toContain("Cam 1's log")
  fireEvent.click(screen.getByTestId("dock-log-close"))

  // an offline light: no rename, no flash, but it can be removed; a right-click opens the menu too
  fireEvent.contextMenu(screen.getByTestId("dock-Gone"))
  expect(screen.getByTestId("dockmenu-rename").getAttribute("aria-disabled")).toBe("true")
  expect(screen.getByTestId("dockmenu-flash").getAttribute("aria-disabled")).toBe("true")
  fireEvent.click(screen.getByTestId("dockmenu-remove"))
  expect(removed).toEqual([["Gone", "udp"]])
})

test("the menu can take a light off its input", () => {
  const patched: any[] = []
  server.onServerEvent('tally.patch', (...args: any[]) => patched.push(args))
  open()
  hubSays()
  lights(light("Cam 2", "2"))
  fireEvent.click(screen.getByTestId("dockmenu-open-Cam 2"))
  fireEvent.click(screen.getByTestId("dockmenu-input"))
  fireEvent.click(screen.getByTestId("dockmenu-channel-none"))
  expect(patched).toEqual([["Cam 2", "udp", null]])
})

test("a light and a phone with the same name: each row's menu acts on its own device", () => {
  const removed: any[] = []
  const patched: any[] = []
  server.onServerEvent('tally.remove', (...args: any[]) => removed.push(args))
  server.onServerEvent('tally.patch', (...args: any[]) => patched.push(args))
  open()
  hubSays()
  lights(light("Cam 1", "1"), { name: "Cam 1", type: "web", channelId: "2", connectedClients: [] })
  const [lightMenu, phoneMenu] = screen.getAllByTestId("dockmenu-open-Cam 1")

  fireEvent.click(phoneMenu)
  expect(screen.getByTestId("dockmenu-head").textContent).toContain("Offline · Channel 2")
  fireEvent.click(screen.getByTestId("dockmenu-remove"))
  expect(removed).toEqual([["Cam 1", "web"]])

  fireEvent.click(lightMenu)
  fireEvent.click(screen.getByTestId("dockmenu-input"))
  fireEvent.click(screen.getByTestId("dockmenu-channel-3"))
  expect(patched).toEqual([["Cam 1", "udp", "3"]])
})

test("a light's log closes when the light is removed", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Gone", "3", ConnectionState.DISCONNECTED))
  fireEvent.click(screen.getByTestId("dockmenu-open-Gone"))
  fireEvent.click(screen.getByTestId("dockmenu-log"))
  expect(screen.getByTestId("dock-log")).toBeInTheDocument()
  lights(light("Cam 1", "1"))
  expect(screen.queryByTestId("dock-log")).toBeNull()
})

test("dimmed lights do not put a bar across the dock: the brightness button says it", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Cam 2", "2"))
  act(() => { server.emitServerEvent('config.state.dimmer', 40) })
  expect(screen.queryByTestId("dock-strip")).toBeNull()
  expect(screen.getByTestId("dimmer").getAttribute("data-dimmed")).toBe("true")
  // something else that needs attention is still said, and its count leaves the dimming out
  act(() => { server.emitServerEvent('mixer.state', { isConnected: false, problem: null }) })
  expect(screen.getByTestId("dock-strip").textContent).toBe("Switcher not connected")
})

test("a phone's menu: rename at once, and remove it even while it is on", () => {
  const removed: any[] = []
  server.onServerEvent('tally.remove', (...args: any[]) => removed.push(args))
  open()
  hubSays()
  lights({ name: "Balcony", type: "web", channelId: "2", connectedClients: [{ address: "192.168.1.40" }] })
  fireEvent.click(screen.getByTestId("dockmenu-open-Balcony"))
  expect(screen.getByTestId("dockmenu-rename").getAttribute("aria-disabled")).toBe("false")
  expect(screen.getByTestId("dockmenu-remove").textContent).toContain("The phone says so")
  fireEvent.click(screen.getByTestId("dockmenu-remove"))
  expect(removed).toEqual([["Balcony", "web"]])
})

test("a light that needs a look shows a small sign on its row; its menu opens its health, with the reason and what to do", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Cam 2", "2"))
  act(() => {
    server.emitServerEvent('health.state', [
      { light: "Cam 1", status: "ok", headline: "Running well", incidents: [], lastHour: 0, rssi: -58, signal: "excellent", uptime: 7400, heap: 23000 },
      { light: "Cam 2", status: "problem", kind: "power", headline: "Lost power at 10:42, just as it lit up", advice: "Use an adapter of at least 2 A.",
        incidents: [{ light: "Cam 2", at: 0, backAt: 9000, cause: "power", summary: "Lost power at 10:42, just as it lit up", advice: "Use an adapter of at least 2 A.", lit: true, restartReason: "POWER_ON" }],
        lastHour: 1, uptime: 30, heap: 22000 },
    ])
  })
  expect(screen.queryByTestId("health-badge-Cam 1")).toBeNull()
  expect(screen.getByTestId("health-badge-Cam 2").getAttribute("data-kind")).toBe("power")
  // the strip says it, so it is seen without opening anything
  expect(screen.getByTestId("dock-strip").textContent).toContain("Cam 2: Lost power at 10:42, just as it lit up")

  fireEvent.click(screen.getByTestId("dockmenu-open-Cam 2"))
  expect(screen.getByTestId("dockmenu-health").textContent).toContain("Lost power")
  fireEvent.click(screen.getByTestId("dockmenu-health"))
  const panel = screen.getByTestId("dock-health")
  expect(panel.textContent).toContain("Cam 2's health")
  expect(screen.getByTestId("health-advice").textContent).toContain("2 A")
  // its signal is not known until it runs the program from 0.9.37
  expect(panel.textContent).toContain("after \"Update lights\"")
  expect(screen.getAllByTestId("health-incident")[0].getAttribute("data-cause")).toBe("power")
  fireEvent.click(screen.getByTestId("dock-health-log"))
  expect(screen.getByTestId("dock-log").textContent).toContain("Cam 2's log")
})

test("lights switched off are said in the dock's strip, even though dimming is not", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Cam 2", "2"))
  act(() => { server.emitServerEvent('config.state.lightsOff', true) })
  expect(screen.getByTestId("dock-strip").textContent).toContain("All lights are switched off")
  expect(screen.getByTestId("dock-strip").getAttribute("data-status")).toBe("fail")
  act(() => { server.emitServerEvent('config.state.lightsOff', false) })
  expect(screen.queryByTestId("dock-strip")).toBeNull()
})

test("each row says LIVE or NEXT, said once: no second on-air line above the rows; a count of the lights on", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Cam 2", "2"), light("Gone", "3", ConnectionState.DISCONNECTED))
  expect(screen.getByTestId("dock-Cam 2").textContent).toContain("live")
  expect(screen.getByTestId("dock-Cam 1").textContent).toContain("next")
  expect(screen.queryByTestId("dock-live")).toBeNull()
  expect(screen.getByTestId("dock-count").textContent).toBe("2 of 3 lights on")
})

test("all lights off: said plainly, with a button that turns them back on", () => {
  const sent: any[] = []
  server.onServerEvent('config.change.lightsOff', (...args: any[]) => sent.push(args))
  open()
  hubSays()
  lights(light("Cam 1", "1"))
  expect(screen.queryByTestId("dock-off")).toBeNull()
  act(() => { server.emitServerEvent('config.state.lightsOff', true) })
  expect(screen.getByTestId("dock-off").textContent).toContain("All lights are off.")
  fireEvent.click(screen.getByTestId("dock-off-turn-on"))
  expect(sent).toEqual([[false]])
})

test("the top bar names the switcher, green while it follows it and red when it does not", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"))
  act(() => { server.emitServerEvent('config.state.mixer', { mixerName: "atem", allowedMixers: ["atem"] }) })
  expect(screen.getByTestId("dock-mixer").textContent).toBe("ATEM")
  expect(screen.getByTestId("dock-mixer").getAttribute("data-connected")).toBe("true")
  act(() => { server.emitServerEvent('mixer.state', { isConnected: false, problem: "ATEM not found" }) })
  expect(screen.getByTestId("dock-mixer").getAttribute("data-connected")).toBe("false")
  act(() => { server.emitServerEvent('config.state.mixer', { mixerName: "null", allowedMixers: ["null"] }) })
  expect(screen.getByTestId("dock-mixer").textContent).toBe("No switcher")
})

test("a row flashes from the keyboard too, and says FLASH while its light does", () => {
  const flashed: any[] = []
  server.onServerEvent('tally.highlight', (...args: any[]) => flashed.push(args))
  open()
  hubSays()
  lights(light("Cam 3", "3"))
  fireEvent.keyDown(screen.getByTestId("dock-Cam 3"), { key: "Enter" })
  expect(flashed).toEqual([["Cam 3", "udp", WALK_FLASH_MS]])
  expect(screen.getByTestId("dock-Cam 3").textContent).toContain("flash")
})

test("the dock's theme keeps the hub's look (sentence-case buttons, outlined messages) under its tighter spacing", () => {
  const overrides = dockTheme.overrides as any
  expect(overrides.MuiButton.root.textTransform).toBe("none")
  expect(overrides.MuiButton.sizeSmall.padding).toBe("3px 8px")
  expect(overrides.MuiAlert.root.borderRadius).toBe(10)
  expect(overrides.MuiAlert.root.padding).toBe("2px 10px")
  expect(overrides.MuiAlert.standardError.border).toBeDefined()
  expect(overrides.MuiDialog.paper.borderRadius).toBe(14)
})

test("the ⚙ opens any page of the hub in the hub's own window, as do the switcher's name and the empty list's link", () => {
  const opened: any[] = []
  const focus = jest.fn()
  const spy = jest.spyOn(window, "open").mockImplementation(((...args: any[]) => { opened.push(args); return { focus } }) as any)
  try {
    open()
    hubSays()
    act(() => { server.emitServerEvent('config.state.mixer', { mixerName: "atem", allowedMixers: ["atem"] }) })
    lights()
    fireEvent.click(screen.getByTestId("dockhub-open"))
    // the hub's side bar, page for page
    const menu = screen.getByTestId("dockhub-menu")
    expect(Array.from(menu.querySelectorAll("[data-testid^=dockhub-]")).map(el => el.textContent))
      .toEqual(["Lights", "Health", "Switcher & settings", "Build a light", "Flasher", "First-time setup", "Use in OBS"])
    fireEvent.click(screen.getByTestId("dockhub-config"))
    // one window, named, so a second page moves it rather than opening another; brought forward
    expect(opened[0][0]).toBe("/config")
    expect(opened[0][1]).toBe("acc-tally-hub")
    expect(focus).toHaveBeenCalled()
    fireEvent.click(screen.getByTestId("dock-mixer"))
    expect(opened[1].slice(0, 2)).toEqual(["/config", "acc-tally-hub"])
    fireEvent.click(screen.getByTestId("dock-build-light"))
    expect(opened[2].slice(0, 2)).toEqual(["/setup/light", "acc-tally-hub"])
    // the dock itself stays the dock
    expect(screen.getByTestId("dock")).toBeInTheDocument()
  } finally {
    spy.mockRestore()
  }
})

test("each light's Wi-Fi signal shows as bars on its row while it is there; a weak one says it with the bars alone", () => {
  open()
  hubSays()
  lights(light("Cam 1", "1"), light("Cam 2", "2"), light("Gone", "3", ConnectionState.DISCONNECTED))
  act(() => {
    server.emitServerEvent('health.state', [
      { light: "Cam 1", status: "ok", headline: "Running well", incidents: [], lastHour: 0, rssi: -58, signal: "excellent" },
      { light: "Cam 2", status: "watch", kind: "signal", headline: "Weak Wi-Fi signal (-81 dBm)", incidents: [], lastHour: 0, rssi: -81, signal: "weak", signalHistory: [-77, -84, -81] },
      { light: "Gone", status: "ok", headline: "Running well", incidents: [], lastHour: 0, rssi: -60, signal: "excellent" },
    ])
  })
  expect(screen.getByTestId("dock-Cam 1-signal").querySelector("svg")!.getAttribute("data-bars")).toBe("4")
  expect(screen.getByTestId("dock-Cam 2-signal").querySelector("svg")!.getAttribute("data-bars")).toBe("1")
  expect(screen.queryByTestId("health-badge-Cam 2")).toBeNull()
  // an old reading is not shown for a light that is not there
  expect(screen.queryByTestId("dock-Gone-signal")).toBeNull()
  // its health has the last minutes as a line, and what helps
  fireEvent.click(screen.getByTestId("dockmenu-open-Cam 2"))
  fireEvent.click(screen.getByTestId("dockmenu-health"))
  expect(screen.getByTestId("signal-trace").textContent).toContain("now -81 dBm · lowest -84 dBm")
  expect(screen.getByTestId("signal-tips").textContent).toContain("-67 dBm or better")
})
