import React from 'react'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import WiringTest from './WiringTest'
import { socket, socketEventEmitter } from '../../hooks/useSocket'

const server = socket as any
const profile = { operator: { kind: "rgb", polarity: "anode", pixels: 5, order: "grb" }, stage: { kind: "none", polarity: "anode", pixels: 0, order: "grb" } } as any

afterEach(() => { server.cleanUp(); jest.useRealTimers() })

const setUp = () => {
  const asked: any[][] = []
  ;['flasher.wiring.start', 'flasher.wiring.show', 'flasher.wiring.stop'].forEach(e =>
    server.onServerEvent(e, (...args: any[]) => asked.push([e, ...args])))
  render(<WiringTest path="/dev/fake" profile={profile} onProfileChange={() => {}} onPassed={() => {}} />)
  return asked
}

test("an answer lost with a dropped connection is asked for again once the page is back", () => {
  const asked = setUp()
  act(() => { screen.getByTestId("wiring-start").click() })
  act(() => { server.emitServerEvent('flasher.wiring.state', { active: true, path: "/dev/fake" }) })
  expect(asked.map(a => a[0])).toEqual(['flasher.wiring.start', 'flasher.wiring.show'])
  expect(screen.getByTestId("wiring-question").textContent).toBe("Sending to the light…")
  // the connection drops and comes back before the answer arrives
  act(() => { socketEventEmitter.emit("connected") })
  expect(asked.map(a => a[0])).toEqual(['flasher.wiring.start', 'flasher.wiring.show', 'flasher.wiring.show'])
  act(() => { server.emitServerEvent('flasher.wiring.state', { active: true, path: "/dev/fake" }) })
  expect(screen.getByTestId("wiring-question").textContent).not.toBe("Sending to the light…")
  // answered: nothing more is sent on the next reconnect
  act(() => { socketEventEmitter.emit("connected") })
  expect(asked).toHaveLength(3)
})

test("a hub that never answers: asked once more, then a message and the test can be started again", () => {
  jest.useFakeTimers()
  const asked = setUp()
  act(() => { screen.getByTestId("wiring-start").click() })
  act(() => { jest.advanceTimersByTime(WiringTest.askAgainMs + 1000) })
  expect(asked.filter(a => a[0] === 'flasher.wiring.start')).toHaveLength(2)
  act(() => { jest.advanceTimersByTime(WiringTest.giveUpMs) })
  expect(screen.getByText("The light did not answer. Unplug it, plug it back in and start the test again.")).toBeInTheDocument()
  expect(screen.getByTestId("wiring-start")).not.toBeDisabled()
})
