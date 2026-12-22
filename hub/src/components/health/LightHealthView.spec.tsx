import React from 'react'
import '@testing-library/jest-dom'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { LightHealthDetails } from './LightHealthView'
import { socket } from '../../hooks/useSocket'
import type { LightHealthSummary } from '../../tally/LightHealth'

const server = socket as any
afterEach(() => server.cleanUp())

const weak: LightHealthSummary = { light: "People", status: "watch", kind: "signal", headline: "Weak Wi-Fi signal (-81 dBm)", incidents: [], lastHour: 0, rssi: -81, signal: "weak", signalHistory: [-79, -81], uptime: 4000, heap: 21000 }

const sentModes = () => {
  const sent: any[] = []
  server.onServerEvent('tally.wifimode', (...args: any[]) => sent.push(args))
  return sent
}

test("a light with a weak signal offers the Wi-Fi mode test; choosing a mode sends it, and says how it went", () => {
  const sent = sentModes()
  const { rerender } = render(<LightHealthDetails health={weak} />)
  // one line until opened
  expect(screen.getByTestId("wifimode").textContent).toContain("Wi-Fi mode: Normal")
  expect(screen.queryByTestId("wifimode-n")).toBeNull()
  fireEvent.click(screen.getByTestId("wifimode-open"))
  expect(screen.getByTestId("wifimode-n")).toHaveAttribute("aria-pressed", "true")
  expect(screen.queryByTestId("wifimode-status")).toBeNull()

  fireEvent.click(screen.getByTestId("wifimode-g"))
  expect(sent).toEqual([["People", "g"]])
  expect(screen.getByTestId("wifimode-g")).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByTestId("wifimode-status").textContent).toContain("Sending Longer range (802.11g) to People")
  // nothing else while it is on its way
  expect(screen.getByTestId("wifimode-b")).toBeDisabled()

  act(() => { server.emitServerEvent('tally.wifimode.result', { tallyName: "Other", mode: "b", outcome: "failed", problem: "x" }) })
  act(() => { server.emitServerEvent('tally.wifimode.result', { tallyName: "People", mode: "g", outcome: "saved" }) })
  expect(screen.getByTestId("wifimode-status").textContent).toContain("People is restarting to join in Longer range (802.11g)")

  // back, in the mode: its own report takes over
  rerender(<LightHealthDetails health={{ ...weak, uptime: 30, wifiMode: { inUse: "g", wanted: "g" } }} />)
  expect(screen.getByTestId("wifimode-status")).toHaveAttribute("data-tone", "testing")
  expect(screen.getByTestId("wifimode-status").textContent).toContain("Testing Longer range (802.11g) for 30 s")
  expect(screen.getByTestId("wifimode-status").textContent).toContain("drop-outs")
  expect(screen.getByTestId("wifimode-b")).not.toBeDisabled()
})

test("a light that could not join in the mode says it went back to Normal", () => {
  render(<LightHealthDetails health={{ ...weak, wifiMode: { inUse: "n", wanted: "b" } }} />)
  expect(screen.getByTestId("wifimode-b")).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByTestId("wifimode-status")).toHaveAttribute("data-tone", "warn")
  expect(screen.getByTestId("wifimode-status").textContent).toContain("could not join the Wi-Fi in Longest range (802.11b), so it went back to Normal until it restarts")
})

test("a light too old for the test says so, and the mode can be tried again", () => {
  const sent = sentModes()
  render(<LightHealthDetails health={weak} />)
  fireEvent.click(screen.getByTestId("wifimode-open"))
  fireEvent.click(screen.getByTestId("wifimode-b"))
  act(() => { server.emitServerEvent('tally.wifimode.result', { tallyName: "People", mode: "b", outcome: "failed", problem: "Its program is too old for this. Update the lights (Lights page, Update lights), then try again." }) })
  expect(screen.getByTestId("wifimode-status")).toHaveAttribute("data-tone", "warn")
  expect(screen.getByTestId("wifimode-status").textContent).toContain("Update the lights")
  expect(screen.getByTestId("wifimode-n")).toHaveAttribute("aria-pressed", "true")
  fireEvent.click(screen.getByTestId("wifimode-b"))
  expect(sent).toEqual([["People", "b"], ["People", "b"]])
})

test("every light that reports its health has the Wi-Fi mode as one line, whatever its signal; one that does not report has none", () => {
  const { rerender } = render(<LightHealthDetails health={{ ...weak, status: "ok", kind: undefined, headline: "Running well", rssi: -55, signal: "excellent", signalHistory: [-55] }} />)
  expect(screen.getByTestId("wifimode").textContent).toContain("Wi-Fi mode: Normal")
  expect(screen.getByTestId("wifimode-open")).toBeInTheDocument()
  expect(screen.queryByTestId("wifimode-n")).toBeNull()
  // the tips only where the signal is not good
  expect(screen.queryByTestId("signal-tips")).toBeNull()
  rerender(<LightHealthDetails health={{ ...weak, status: "ok", kind: undefined, headline: "Running well", rssi: -71, signal: "fair", signalHistory: [-70, -72] }} />)
  expect(screen.getByTestId("signal-tips")).toBeInTheDocument()
  expect(screen.getByTestId("wifimode")).toBeInTheDocument()
  rerender(<LightHealthDetails health={{ ...weak, heap: undefined }} />)
  expect(screen.queryByTestId("wifimode")).toBeNull()
})

test("a light under test keeps the control with a good signal, to set it back", () => {
  const sent = sentModes()
  render(<LightHealthDetails health={{ ...weak, status: "ok", rssi: -55, signal: "excellent", signalHistory: [-55], wifiMode: { inUse: "g", wanted: "g" } }} />)
  expect(screen.getByTestId("wifimode")).toBeInTheDocument()
  // the mode it is in already is no change
  fireEvent.click(screen.getByTestId("wifimode-g"))
  expect(sent).toEqual([])
  fireEvent.click(screen.getByTestId("wifimode-n"))
  expect(sent).toEqual([["People", "n"]])
})

test("a light's health in three parts, with the tips one tap away and the latest of what happened", () => {
  const asked = (n: number) => ({ light: "People", at: n, cause: "asked", summary: `Restarted ${n}, as asked` })
  render(<LightHealthDetails health={{ ...weak, incidents: [1, 2, 3, 4, 5, 6].map(asked) as any }} />)
  expect(screen.getByTestId("health-callout").textContent).toContain("Weak Wi-Fi signal")
  expect(screen.getByTestId("health-signal").textContent).toContain("-81 dBm")
  expect(screen.getByTestId("signal-tips-open")).toHaveAttribute("aria-expanded", "false")
  fireEvent.click(screen.getByTestId("signal-tips-open"))
  expect(screen.getByTestId("signal-tips-open")).toHaveAttribute("aria-expanded", "true")
  expect(screen.getAllByTestId("health-incident")).toHaveLength(4)
  fireEvent.click(screen.getByTestId("health-incidents-all"))
  expect(screen.getAllByTestId("health-incident")).toHaveLength(6)
})
