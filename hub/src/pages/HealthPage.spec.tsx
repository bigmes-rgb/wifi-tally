import React from 'react'
import '@testing-library/jest-dom'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HealthPage from './HealthPage'
import { socket } from '../hooks/useSocket'
import { ConnectionState } from '../domain/Tally'

const server = socket as any
const light = (name: string, channelId?: string, state = ConnectionState.CONNECTED) =>
  ({ name, type: "udp", channelId, address: "192.168.1.20", port: 7411, state, program: "abc" })

beforeEach(() => { server.connected = true })
afterEach(() => { server.cleanUp(); server.connected = false })

const twoLights = () => act(() => {
  server.emitServerEvent('channel.state', { channels: [{ id: "1", name: "Wide" }, { id: "2" }] })
  server.emitServerEvent('tally.state', { tallies: [light("Cam 2", "2"), light("Cam 1", "1"), { name: "Phone", type: "web", channelId: "1", connectedClients: [] }] })
  server.emitServerEvent('health.state', [
    { light: "Cam 1", status: "ok", headline: "Running well", incidents: [], lastHour: 0, rssi: -63, signal: "good", signalHistory: [-64, -63], uptime: 7400, heap: 23552 },
    { light: "Cam 2", status: "watch", kind: "signal", headline: "Weak Wi-Fi signal (-81 dBm)", advice: "Move it closer to the access point.", incidents: [], lastHour: 0, rssi: -81, signal: "weak", uptime: 120, heap: 22000 },
  ])
})

test("first whether the lights are all right, then one row each in the switcher's order, which opens to the rest", () => {
  render(<MemoryRouter initialEntries={["/health"]}><HealthPage /></MemoryRouter>)
  twoLights()
  const summary = screen.getByTestId("health-summary")
  expect(summary.textContent).toContain("Cam 2 needs a look")
  expect(summary.textContent).toContain("Weak Wi-Fi signal (-81 dBm)")
  expect(summary.getAttribute("data-status")).toBe("watch")
  // lights only: a phone has no power supply or Wi-Fi of its own to look after here
  expect(screen.queryByTestId("healthrow-Phone")).toBeNull()
  const rows = Array.from(document.querySelectorAll("[data-testid^=healthrow-Cam]:not(button)")).map(e => e.getAttribute("data-testid"))
  expect(rows).toEqual(["healthrow-Cam 1", "healthrow-Cam 2"])
  // a row says how it is, its signal, drop-outs and how long it has run; the rest waits until it is opened
  const row1 = screen.getByTestId("healthrow-Cam 1")
  expect(row1.textContent).toContain("Running well")
  expect(row1.textContent).toContain("-63 dBm")
  expect(row1.textContent).toContain("2 h 3 min")
  expect(screen.queryByTestId("health-Cam 1")).toBeNull()
  fireEvent.click(screen.getByTestId("healthrow-Cam 1-open"))
  expect(screen.getByTestId("healthrow-Cam 1-open")).toHaveAttribute("aria-expanded", "true")
  expect(screen.getByTestId("health-Cam 1").textContent).toContain("-63 dBm")
  expect(screen.getByTestId("health-Cam 1").textContent).toContain("23 KB")
  // running well: the row says so already, so no card repeats it
  expect(screen.getByTestId("health-Cam 1").querySelector("[data-testid=health-callout]")).toBeNull()
  // "What to do" opens the light that needs a look, with its advice on top
  fireEvent.click(screen.getByTestId("health-show-Cam 2"))
  expect(screen.getByTestId("health-Cam 2").getAttribute("data-status")).toBe("watch")
  expect(screen.getByTestId("health-advice").textContent).toContain("closer to the access point")
})

test("all running well says so, and nothing more", () => {
  render(<MemoryRouter initialEntries={["/health"]}><HealthPage /></MemoryRouter>)
  act(() => {
    server.emitServerEvent('channel.state', { channels: [{ id: "1" }] })
    server.emitServerEvent('tally.state', { tallies: [light("Cam 1", "1"), light("Cam 2", "1")] })
    server.emitServerEvent('health.state', [{ light: "Cam 1", status: "ok", headline: "Running well", incidents: [], lastHour: 0 }])
  })
  expect(screen.getByTestId("health-summary").textContent).toContain("All 2 lights are running well")
  expect(screen.getByTestId("health-summary").getAttribute("data-status")).toBe("ok")
})

test("a light's card in the hub leads to its row, opened", () => {
  render(<MemoryRouter initialEntries={["/health#light-Cam%202"]}><HealthPage /></MemoryRouter>)
  twoLights()
  expect(screen.getByTestId("healthrow-Cam 2-open")).toHaveAttribute("aria-expanded", "true")
  expect(screen.getByTestId("healthrow-Cam 1-open")).toHaveAttribute("aria-expanded", "false")
})

test("Clear: one light's warning, or every light's, once they are fine again", () => {
  const cleared: any[] = []
  server.onServerEvent('health.clear', (...args: any[]) => cleared.push(args))
  render(<MemoryRouter initialEntries={["/health"]}><HealthPage /></MemoryRouter>)
  const wifi = { status: "watch", kind: "wifi", headline: "Lost the Wi-Fi at 12:26 for 4 min: it could not find the Wi-Fi", incidents: [], lastHour: 1 }
  act(() => {
    server.emitServerEvent('channel.state', { channels: [{ id: "1" }, { id: "2" }] })
    server.emitServerEvent('tally.state', { tallies: [light("Cam 1", "1"), light("Cam 2", "2")] })
    server.emitServerEvent('health.state', [{ light: "Cam 1", ...wifi }, { light: "Cam 2", status: "ok", headline: "Running well", incidents: [], lastHour: 0 }])
  })
  fireEvent.click(screen.getByTestId("healthrow-Cam 1-open"))
  fireEvent.click(screen.getByTestId("healthrow-Cam 2-open"))
  // only a light with something to clear has the button
  expect(screen.queryByTestId("health-clear-Cam 2")).toBeNull()
  act(() => { screen.getByTestId("health-clear-Cam 1").click() })
  act(() => { screen.getByTestId("health-clear-all").click() })
  expect(cleared).toEqual([["Cam 1"], []])
})
