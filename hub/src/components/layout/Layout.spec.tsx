import React from 'react'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Layout from './Layout'
import ObsPage from '../../pages/ObsPage'
import { socket } from '../../hooks/useSocket'
import { ConnectionState } from '../../domain/Tally'

const server = socket as any

const light = (name: string, channelId?: string, state = ConnectionState.CONNECTED) =>
  ({ name, type: "udp", channelId, address: "192.168.1.20", port: 7411, state, program: "abc" })
const hubSays = (mixer = true) => act(() => {
  server.emitServerEvent('mixer.state', { isConnected: mixer, problem: mixer ? null : "No ATEM answers at 192.168.1.240." })
  server.emitServerEvent('config.state.mixer', { mixerName: "atem" })
  server.emitServerEvent('channel.state', { channels: [{ id: "1", name: "Wide" }, { id: "2" }, { id: "3" }] })
  server.emitServerEvent('hub.others', [])
  server.emitServerEvent('hub.info', { hostname: "BOOTH", addresses: ["192.168.1.5"], tallyPort: 7411, programStamp: "abc" })
  server.emitServerEvent('config.state.dimmer', 100)
  server.emitServerEvent('program.state', { programs: ["2"], previews: ["1"] })
  server.emitServerEvent('tally.state', { tallies: [light("Cam 1", "1"), light("Cam 2", "2"), light("Gone", "3", ConnectionState.DISCONNECTED)] })
})
const open = (path: string, page = <Layout testId="x"><div /></Layout>) => render(<MemoryRouter initialEntries={[path]}>{page}</MemoryRouter>)

beforeEach(() => { server.connected = true })
afterEach(() => { server.cleanUp(); server.connected = false })

test("the top bar says what is on air and next, by the lights' names, and which switcher it follows", () => {
  open("/")
  hubSays()
  expect(screen.getByTestId("hub-live-program").textContent).toContain("Cam 2")
  expect(screen.getByTestId("hub-live-preview").textContent).toContain("Cam 1")
  expect(screen.getByTestId("mixer-connected").textContent).toBe("ATEM")
  expect(screen.getByTestId("mixer-connected").getAttribute("data-connected")).toBe("true")
  expect(screen.getByTestId("hub-connected").getAttribute("data-connected")).toBe("true")
  // the switcher gone: no on air to show, and the pill says so
  act(() => {
    server.emitServerEvent('mixer.state', { isConnected: false, problem: "No ATEM answers at 192.168.1.240." })
    server.emitServerEvent('program.state', { programs: null, previews: null })
  })
  expect(screen.queryByTestId("hub-live")).toBeNull()
  expect(screen.getByTestId("hub-live-quiet").textContent).toBe("Waiting for the ATEM…")
  expect(screen.getByTestId("mixer-connected").getAttribute("data-connected")).toBe("false")
})

test("the page list marks the page shown and counts the lights that are on", () => {
  open("/setup/light")
  hubSays()
  expect(screen.getByTestId("nav-build").getAttribute("aria-current")).toBe("page")
  // "Build a light" lives under /setup too; the first-time setup is not marked for it
  expect(screen.getByTestId("nav-setup").getAttribute("aria-current")).toBeNull()
  expect(screen.getByTestId("nav-lights").getAttribute("aria-current")).toBeNull()
  expect(screen.getByTestId("tallies-connected").textContent).toBe("2/3")
})

test("the OBS page gives both docks' names and addresses, ready to copy", async () => {
  const copied: string[] = []
  Object.assign(navigator, { clipboard: { writeText: async (text: string) => { copied.push(text) } } })
  open("/obs", <ObsPage />)
  hubSays()
  expect(screen.getByTestId("nav-obs").getAttribute("aria-current")).toBe("page")
  expect(screen.getByTestId("obs-dock-name").textContent).toBe("ACC Tally")
  expect(screen.getByTestId("obs-dock-url").textContent).toBe(`${window.location.origin}/dock`)
  expect(screen.getByTestId("obs-hub-name").textContent).toBe("ACC Tally Hub")
  expect(screen.getByTestId("obs-hub-url").textContent).toBe(`${window.location.origin}/`)
  // OBS on another computer: the hub's own address
  expect(screen.getByTestId("obs-elsewhere").textContent).toContain("192.168.1.5")
  await act(async () => { screen.getByTestId("obs-dock-url-copy").click() })
  expect(copied).toEqual([`${window.location.origin}/dock`])
  expect(screen.getByTestId("obs-dock-url-copy").textContent).toBe("Copied")
})
