/**
 * @jest-environment node
 */
import dgram from 'dgram'
import { AppConfiguration } from '../lib/AppConfiguration'
import ServerEventEmitter from '../lib/ServerEventEmitter'
import TallyContainer from './TallyContainer'
import UdpTallyDriver from './UdpTallyDriver'
import LightHealth from './LightHealth'

// The real driver on a real port: what happens to the lights when Windows reports a network hiccup on it.
const until = async (check: () => boolean, ms = 3000) => {
  const end = Date.now() + ms
  while (!check()) {
    if (Date.now() > end) throw new Error("timed out")
    await new Promise(r => setTimeout(r, 20))
  }
}

let driver: UdpTallyDriver
let light: dgram.Socket
afterEach(() => {
  driver?.close()
  light?.close()
  jest.restoreAllMocks()
})

test("a failed port opens again by itself, and the lights are heard again", async () => {
  jest.spyOn(console, "log").mockImplementation(() => {})
  const errors = jest.spyOn(console, "error").mockImplementation(() => {})
  jest.spyOn(console, "warn").mockImplementation(() => {})
  jest.spyOn(console, "info").mockImplementation(() => {})
  UdpTallyDriver.reopenAfterMs = 50
  const emitter = new ServerEventEmitter()
  const config = new AppConfiguration(emitter)
  ;(config as any).tallyPort = 0 // any free port
  const container = new TallyContainer(config, emitter)
  driver = new UdpTallyDriver(config, container)
  const health = new LightHealth()
  driver.health = health
  await new Promise(r => driver.io.once('listening', r))

  light = dgram.createSocket('udp4')
  const call = () => new Promise(r => light.send('tally-ho "Cam 1" "files"', (driver.io.address() as any).port, '127.0.0.1', r))
  await call()
  await until(() => container.get("Cam 1", "udp")?.isConnected() === true)

  // Windows says the network dropped (a Wi-Fi reconnect, the computer waking up): the port reports an error
  const failed = driver.io
  failed.emit('error', new Error('recvmsg ENETRESET'))
  expect(errors.mock.calls[0][0]).toMatch(/lights' network port failed \(recvmsg ENETRESET\)\. Opening it again/)
  // nothing thrown while it is down: the keep-alives skip it
  expect(() => driver.updateTallyState(container.get("Cam 1", "udp") as any, null, null)).not.toThrow()

  // open again, on a new socket, and a light calling in is heard
  expect(health.summary("Cam 1").headline).toBe("Running well")
  await until(() => driver.io !== failed && (health as any).deaf?.to !== undefined)
  const heardBefore = driver.lastTallyReport.get("Cam 1")
  await call()
  await until(() => driver.lastTallyReport.get("Cam 1") !== heardBefore)
  expect(container.get("Cam 1", "udp")?.isConnected()).toBe(true)
})
