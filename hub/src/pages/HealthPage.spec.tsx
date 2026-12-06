import React from 'react'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import HealthPage from './HealthPage'
import { socket } from '../hooks/useSocket'
import { ConnectionState } from '../domain/Tally'

const server = socket as any
const light = (name: string, channelId?: string, state = ConnectionState.CONNECTED) =>
  ({ name, type: "udp", channelId, address: "192.168.1.20", port: 7411, state, program: "abc" })

beforeEach(() => { server.connected = true })
afterEach(() => { server.cleanUp(); server.connected = false })

test("every light's health on one page, in the switcher's order, with what needs a look said first", () => {
  render(<MemoryRouter initialEntries={["/health"]}><HealthPage /></MemoryRouter>)
  act(() => {
    server.emitServerEvent('channel.state', { channels: [{ id: "1", name: "Wide" }, { id: "2" }] })
    server.emitServerEvent('tally.state', { tallies: [light("Cam 2", "2"), light("Cam 1", "1"), { name: "Phone", type: "web", channelId: "1", connectedClients: [] }] })
    server.emitServerEvent('health.state', [
      { light: "Cam 1", status: "ok", headline: "Running well", incidents: [], lastHour: 0, rssi: -63, signal: "good", uptime: 7400, heap: 23552 },
      { light: "Cam 2", status: "watch", kind: "signal", headline: "Weak Wi-Fi signal (-81 dBm)", advice: "Move it closer to the access point.", incidents: [], lastHour: 0, rssi: -81, signal: "weak", uptime: 120, heap: 22000 },
    ])
  })
  expect(screen.getByTestId("health-summary").textContent).toContain("Cam 2 needs a look.")
  // lights only: a phone has no power supply or Wi-Fi of its own to look after here
  expect(screen.queryByTestId("health-Phone")).toBeNull()
  const cards = Array.from(document.querySelectorAll("[data-testid^=health-Cam]")).map(e => e.getAttribute("data-testid"))
  expect(cards).toEqual(["health-Cam 1", "health-Cam 2"])
  expect(screen.getByTestId("health-Cam 1").textContent).toContain("good, -63 dBm")
  expect(screen.getByTestId("health-Cam 1").textContent).toContain("2 h 3 min")
  expect(screen.getByTestId("health-Cam 1").textContent).toContain("23 KB")
  expect(screen.getByTestId("health-Cam 2").getAttribute("data-status")).toBe("watch")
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
  // only a light with something to clear has the button
  expect(screen.queryByTestId("health-clear-Cam 2")).toBeNull()
  act(() => { screen.getByTestId("health-clear-Cam 1").click() })
  act(() => { screen.getByTestId("health-clear-all").click() })
  expect(cleared).toEqual([["Cam 1"], []])
})
