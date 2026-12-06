import React from 'react'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import DockHealthDialog from './DockHealthDialog'
import { ConnectionState, UdpTally } from '../../domain/Tally'
import { socket } from '../../hooks/useSocket'

const server = socket as any
afterEach(() => server.cleanUp())

test("the dock clears a light's warning too, and only when there is one", () => {
  const cleared: any[] = []
  server.onServerEvent('health.clear', (...args: any[]) => cleared.push(args))
  const cam = new UdpTally("Booth", "3", "192.168.1.9", 7411, ConnectionState.CONNECTED)
  const warned = { light: "Booth", status: "watch", kind: "wifi", headline: "Lost the Wi-Fi at 12:26 for 4 min", incidents: [], lastHour: 1 } as any
  const { rerender } = render(<DockHealthDialog tally={cam} health={warned} onClose={() => {}} onLog={() => {}} />)
  act(() => { screen.getByTestId("dock-health-clear").click() })
  expect(cleared).toEqual([["Booth"]])
  rerender(<DockHealthDialog tally={cam} health={{ ...warned, status: "ok", lastHour: 0 }} onClose={() => {}} onLog={() => {}} />)
  expect(screen.queryByTestId("dock-health-clear")).toBeNull()
})
