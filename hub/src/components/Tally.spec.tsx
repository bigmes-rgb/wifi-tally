import React from 'react'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TallyComponent from './Tally'
import { ConnectionState, UdpTally } from '../domain/Tally'
import { socket } from '../hooks/useSocket'

const server = socket as any

afterEach(() => server.cleanUp())

test("the card header names the light and the input it stands for", () => {
  const onWide = new UdpTally("Cam 1", "1", "192.168.1.20", 7411, ConnectionState.CONNECTED)
  const onTwo = new UdpTally("Cam 2", "2", "192.168.1.21", 7411, ConnectionState.CONNECTED)
  const spare = new UdpTally("Spare", undefined, "192.168.1.22", 7411, ConnectionState.CONNECTED)
  render(<MemoryRouter><TallyComponent tally={onWide} /><TallyComponent tally={onTwo} /><TallyComponent tally={spare} /></MemoryRouter>)
  act(() => { server.emitServerEvent('channel.state', { channels: [{ id: "1", name: "Wide" }, { id: "2" }] }) })
  expect(screen.getByTestId("tally-Cam 1-input").textContent).toBe("Wide")
  expect(screen.getByTestId("tally-Cam 2-input").textContent).toBe("Channel 2")
  expect(screen.getByTestId("tally-Spare-input").textContent).toBe("No input")
})

test("a light's warning clears from its card with the ×; the light is fine now", () => {
  const cleared: any[] = []
  server.onServerEvent('health.clear', (...args: any[]) => cleared.push(args))
  const cam = new UdpTally("Cam 1", "1", "192.168.1.20", 7411, ConnectionState.CONNECTED)
  render(<MemoryRouter><TallyComponent tally={cam} /></MemoryRouter>)
  act(() => {
    server.emitServerEvent('health.state', [{ light: "Cam 1", status: "problem", kind: "wifi", headline: "Lost the Wi-Fi at 12:26 for 4 min (2 times in the last hour)", incidents: [], lastHour: 2 }])
  })
  expect(screen.getByTestId("tally-Cam 1-health").textContent).toContain("Lost the Wi-Fi at 12:26")
  act(() => { screen.getByTestId("tally-Cam 1-health-clear").click() })
  expect(cleared).toEqual([["Cam 1"]])
  // the hub answers with the light running well: the band goes
  act(() => { server.emitServerEvent('health.state', [{ light: "Cam 1", status: "ok", headline: "Running well", incidents: [], lastHour: 0 }]) })
  expect(screen.queryByTestId("tally-Cam 1-health")).toBeNull()
})
