/**
 * @jest-environment node
 */
import { EventEmitter } from 'events'
import { AppConfiguration } from '../lib/AppConfiguration'
import { ConnectionState, UdpTally } from '../domain/Tally'
import UdpTallyDriver from './UdpTallyDriver'

// the driver without its network port: what it would send each light is collected instead
const setUp = () => {
  const config = new AppConfiguration(new EventEmitter())
  const sent: string[] = []
  const driver = Object.create(UdpTallyDriver.prototype) as UdpTallyDriver
  ;(driver as any).configuration = config
  ;(driver as any).switcherLostAt = null
  ;(driver as any).io = { send: (msg: string) => sent.push(msg) }
  const light = new UdpTally("Cam 1", "1", "192.168.1.20", 7411, ConnectionState.CONNECTED)
  return { config, driver, sent, light }
}

let now = 0
beforeEach(() => { now = 1_000_000; jest.spyOn(Date, "now").mockImplementation(() => now) })
afterEach(() => { jest.restoreAllMocks() })

test("with the switcher gone for 5 minutes the lights rest dark, and light again when it is back", () => {
  const { driver, sent, light } = setUp()
  driver.updateTallyState(light, ["1"], [])
  expect(sent.pop()).toMatch(/^O\d{3}\/000\/000/) // on air: red
  // the switcher goes away: first the blue "no switcher" blink, as before
  driver.updateTallyState(light, null, null)
  expect(sent.pop()).not.toBe(UdpTallyDriver.DARK)
  now += 4 * 60 * 1000
  driver.updateTallyState(light, null, null)
  expect(sent.pop()).not.toBe(UdpTallyDriver.DARK)
  // five minutes: dark
  now += 60 * 1000
  driver.updateTallyState(light, null, null)
  expect(sent.pop()).toBe(UdpTallyDriver.DARK)
  // a flash still shows, to find a light
  light.setHighlight(true)
  driver.updateTallyState(light, null, null)
  expect(sent.pop()).not.toBe(UdpTallyDriver.DARK)
  light.setHighlight(false)
  // the switcher is back: the lights follow it at once
  driver.updateTallyState(light, ["1"], [])
  expect(sent.pop()).toMatch(/^O\d{3}\/000\/000/)
  // and the 5 minutes start over the next time it goes
  driver.updateTallyState(light, null, null)
  expect(sent.pop()).not.toBe(UdpTallyDriver.DARK)
})

test('"All lights off" darkens every light at once, whatever the switcher says, until it is turned off again', () => {
  const { config, driver, sent, light } = setUp()
  config.setLightsOff(true)
  driver.updateTallyState(light, ["1"], [])
  expect(sent.pop()).toBe(UdpTallyDriver.DARK)
  light.setHighlight(true)
  driver.updateTallyState(light, ["1"], [])
  expect(sent.pop()).not.toBe(UdpTallyDriver.DARK)
  light.setHighlight(false)
  config.setLightsOff(false)
  driver.updateTallyState(light, ["1"], [])
  expect(sent.pop()).toMatch(/^O\d{3}\/000\/000/)
})
