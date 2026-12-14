-- "Change Wi-Fi on all lights": the hub sends a new Wi-Fi, the light saves it safely, keeps the
-- old one to go back to, and tries the new one once the current network goes away.

local memoryFiles = require "spec.memory_files"

local ini = "/FLASH/tally-settings.ini"
local base = "station.ssid=Church\nstation.password=old-pass\ntally.name=Cam 1\noperator.ws2812=5 grb\n"

-- what the hub sends: "wifi <ssid in hex> <password in hex>"
local hex = function(s) return (s:gsub(".", function(c) return string.format("%02x", c:byte()) end)) end
-- my-wifi-handover.lua is loaded only when that message arrives, as my-tally.lua does
local saveWifi = function(ssid, pw) return dofile("src/my-wifi-handover.lua")("wifi " .. hex(ssid) .. " " .. hex(pw)) end

describe("saving a Wi-Fi sent by the hub", function()
    require "spec.nodemcu-mock"
    local realIt = it
    it = function(name, func) insulate(function() realIt(name, func) end) end
    _G.MyLog = { warning = function() end, info = function() end, error = function() end }
    -- the module answers the hub itself; here only the saving is under test
    _G.MyTally = { send = function() end }
    _G.tmr = { ALARM_SINGLE = "single", create = function() return { alarm = function() end } end }

    it("saves the new network, keeps the old one to go back to, and keeps every other setting", function()
        local files = memoryFiles({ [ini] = base })
        require "src.my-settings"
        assert.is_true(saveWifi("Church-New", "new=pass"))
        assert.is_same("Church-New", MySettings.staSsid())
        assert.is_same("new=pass", MySettings.staPw())
        assert.is_same("Church", MySettings.staPrevSsid())
        assert.is_same("old-pass", MySettings.staPrevPw())
        assert.truthy(files[ini]:find("tally.name=Cam 1", 1, true))
        assert.truthy(files[ini]:find("operator.ws2812=5 grb", 1, true))
        assert.is_nil(files[ini .. ".new"])
        assert.is_nil(files[ini .. ".bak"])
    end)

    it("reads the saved file back the same way after a restart", function()
        local files = memoryFiles({ [ini] = base })
        require "src.my-settings"
        assert.is_true(saveWifi("Church-New", "new-pass"))
        local saved = files[ini]
        package.loaded["src.my-settings"] = nil
        memoryFiles({ [ini] = saved })
        require "src.my-settings"
        assert.is_same("Church-New", MySettings.staSsid())
        assert.is_same("Church", MySettings.staPrevSsid())
        assert.is_same("old-pass", MySettings.staPrevPw())
    end)

    it("saves a new name sent by the hub and keeps every other setting", function()
        local files = memoryFiles({ [ini] = base })
        require "src.my-settings"
        assert.is_true(dofile("src/my-wifi-handover.lua")("name " .. hex("Stage left")))
        assert.truthy(files[ini]:find("tally.name=Stage left\n", 1, true))
        assert.is_nil(files[ini]:find("tally.name=Cam 1", 1, true))
        assert.truthy(files[ini]:find("station.ssid=Church", 1, true))
        assert.truthy(files[ini]:find("operator.ws2812=5 grb", 1, true))
        assert.is_nil(files[ini .. ".bak"])
    end)

    it("refuses a name the light could not use", function()
        local files = memoryFiles({ [ini] = base })
        require "src.my-settings"
        local rename = dofile("src/my-wifi-handover.lua")
        assert.is_false(rename("name " .. hex("")))
        assert.is_false(rename("name " .. hex(string.rep("x", 27))))
        assert.is_false(rename("name " .. hex('a"b')))
        assert.is_same(base, files[ini])
    end)

    it("saves a Wi-Fi mode to try, answers the hub, and restarts to join in it", function()
        local files = memoryFiles({ [ini] = base })
        require "src.my-settings"
        local sent, alarms, phymodes, restarted = {}, {}, {}, 0
        _G.MyTally = { send = function(_, data) table.insert(sent, data) end }
        _G.tmr = { ALARM_SINGLE = "single", create = function() return { alarm = function(_, ms, _, fn) table.insert(alarms, { ms = ms, fn = fn }) end } end }
        _G.wifi = { PHYMODE_N = 3, setphymode = function(m) table.insert(phymodes, m) end }
        _G.node.restart = function() restarted = restarted + 1 end
        assert.is_true(dofile("src/my-wifi-handover.lua")("wifi mode g"))
        assert.is_same("g", files["wifi-mode"])
        assert.is_same({ 'wifimode-saved "Cam 1" g' }, sent)
        assert.is_same(base, files[ini])
        -- the answer leaves first; the mode is set by my-wifi-mode.lua as the light joins again
        assert.is_same(0, restarted)
        assert.is_same(500, alarms[1].ms)
        alarms[1].fn()
        assert.is_same(1, restarted)
        assert.is_same({ 3 }, phymodes)
    end)

    it("goes back to the usual Wi-Fi mode when the hub says n", function()
        local files = memoryFiles({ [ini] = base, ["wifi-mode"] = "b" })
        require "src.my-settings"
        local sent = {}
        _G.MyTally = { send = function(_, data) table.insert(sent, data) end }
        assert.is_true(dofile("src/my-wifi-handover.lua")("wifi mode n"))
        assert.is_nil(files["wifi-mode"])
        assert.is_same({ 'wifimode-saved "Cam 1" n' }, sent)
    end)

    it("answers wifimode-failed when it cannot save the mode, and does not restart", function()
        memoryFiles({ [ini] = base })
        require "src.my-settings"
        local open = file.open
        file.open = function(name, mode) if name == "wifi-mode" then return nil end return open(name, mode) end
        local sent, alarms = {}, 0
        _G.MyTally = { send = function(_, data) table.insert(sent, data) end }
        _G.tmr = { ALARM_SINGLE = "single", create = function() return { alarm = function() alarms = alarms + 1 end } end }
        assert.is_false(dofile("src/my-wifi-handover.lua")("wifi mode b"))
        assert.is_same({ 'wifimode-failed "Cam 1" b' }, sent)
        assert.is_same(0, alarms)
    end)

    it("refuses a garbled message and leaves the settings alone", function()
        local files = memoryFiles({ [ini] = base })
        require "src.my-settings"
        assert.is_false(dofile("src/my-wifi-handover.lua")("wifi 4368757 zz"))
        assert.is_same(base, files[ini])
        assert.is_same("Church", MySettings.staSsid())
    end)

    it("starts from the backup when a save was cut off between its two renames", function()
        memoryFiles({ [ini .. ".bak"] = base })
        require "src.my-settings"
        assert.is_same("Church", MySettings.staSsid())
    end)
end)

describe("joining Wi-Fi after the hub sent a new one", function()
    require "spec.nodemcu-mock"
    local realIt = it
    it = function(name, func) insulate(function() realIt(name, func) end) end

    local function setup(previous, mode)
        local handlers, configured, pending, phymodes, warnings = {}, {}, {}, {}, {}
        _G.wifi = {
            STATION = 1,
            PHYMODE_B = 1, PHYMODE_G = 2, PHYMODE_N = 3,
            setphymode = function(m) table.insert(phymodes, m) end,
            setmode = function() end,
            setmaxtxpower = function() end,
            sta = {
                config = function(c) table.insert(configured, c.ssid) end,
                sethostname = function() end,
                connect = function() end,
                disconnect = function() end,
            },
            eventmon = {
                STA_CONNECTED = 1, STA_DISCONNECTED = 2, STA_GOT_IP = 3, STA_DHCP_TIMEOUT = 4,
                reason = { NO_AP_FOUND = 201, AUTH_EXPIRE = 2 },
                register = function(event, fn) handlers[event] = fn end,
            },
        }
        -- one-shot timers, run by the test
        _G.tmr = { ALARM_SINGLE = 0, create = function() return { alarm = function(_, _, _, fn) table.insert(pending, fn) end } end }
        _G.MyLed = { waitForWifiConnection = function() end, waitForWifiIp = function() end, waitForServerConnection = function() end }
        _G.MyTally = { connect = function() end }
        _G.MyLog = { info = function() end, warning = function(m) table.insert(warnings, m) end, error = function() end }
        -- the Wi-Fi mode the hub asked for (my-wifi-handover.lua saved it), loaded as on the light
        memoryFiles(mode and { ["wifi-mode"] = mode } or {})
        _G.wifiModeWanted, _G.wifiModeFellBack = nil, nil
        package.loaded["my-wifi-mode"] = nil
        package.preload["my-wifi-mode"] = function() return dofile("src/my-wifi-mode.lua") end
        _G.MySettings = {
            staSsid = function() return "Church-New" end, staPw = function() return "new-pass" end,
            staPrevSsid = function() return previous end, staPrevPw = function() return "old-pass" end,
            hostName = function() return "Tally-Cam-1" end,
        }
        require "src.my-wifi"
        local failJoin = function()
            handlers[2]({ SSID = configured[#configured], reason = 201 })
            table.remove(pending, 1)()
        end
        return { configured = configured, phymodes = phymodes, warnings = warnings, failJoin = failJoin, gotIp = function() handlers[3]({ IP = "10.0.0.9" }) end }
    end

    it("tries the new network first, and the previous one after three failures, back and forth", function()
        local t = setup("Church")
        MyWifi.connect()
        assert.is_same("Church-New", t.configured[1])
        t.failJoin(); t.failJoin()
        assert.is_same("Church-New", t.configured[#t.configured])
        t.failJoin()
        assert.is_same("Church", t.configured[#t.configured])
        t.failJoin(); t.failJoin(); t.failJoin()
        assert.is_same("Church-New", t.configured[#t.configured])
    end)

    it("without a previous network it keeps trying the one it has", function()
        local t = setup(nil)
        MyWifi.connect()
        for _ = 1, 7 do t.failJoin() end
        for _, ssid in ipairs(t.configured) do assert.is_same("Church-New", ssid) end
    end)

    it("leaves the Wi-Fi mode alone while none is under test", function()
        local t = setup(nil)
        MyWifi.connect()
        t.failJoin(); t.failJoin()
        assert.is_same({}, t.phymodes)
    end)

    it("joins in the Wi-Fi mode under test, and tells the health line", function()
        local t = setup(nil, "g")
        MyWifi.connect()
        assert.is_same({ 2 }, t.phymodes)
        assert.is_same("Church-New", t.configured[1])
        assert.is_same("g", _G.wifiModeWanted)
        assert.is_nil(package.loaded["my-wifi-mode"])
    end)

    it("goes back to 802.11n after 5 failed tries in a row, says so, and stays there until it restarts", function()
        local t = setup(nil, "b")
        MyWifi.connect()
        for _ = 1, 4 do t.failJoin() end
        assert.is_same({ 1, 1, 1, 1, 1 }, t.phymodes)
        assert.is_same({}, t.warnings)
        t.failJoin()
        assert.is_same(3, t.phymodes[#t.phymodes])
        assert.is_same(1, #t.warnings)
        assert.truthy(t.warnings[1]:find("802.11b", 1, true))
        -- joined in 802.11n, and lost again: it does not try 802.11b again before a restart
        t.gotIp()
        t.failJoin()
        assert.is_same(3, t.phymodes[#t.phymodes])
        assert.is_same(1, #t.warnings)
        -- the health line still says which mode was asked for
        assert.is_same("b", _G.wifiModeWanted)
    end)

    it("counts only failures in a row: a light that joined starts again from none", function()
        local t = setup(nil, "g")
        MyWifi.connect()
        for _ = 1, 4 do t.failJoin() end
        t.gotIp()
        for _ = 1, 4 do t.failJoin() end
        for _, m in ipairs(t.phymodes) do assert.is_same(2, m) end
        assert.is_same({}, t.warnings)
    end)

    it("still goes back to the previous network after three failures while a mode is under test", function()
        local t = setup("Church", "g")
        MyWifi.connect()
        for _ = 1, 3 do t.failJoin() end
        assert.is_same("Church", t.configured[#t.configured])
        assert.is_same(2, t.phymodes[#t.phymodes])
        t.failJoin(); t.failJoin()
        assert.is_same(3, t.phymodes[#t.phymodes])
        t.failJoin()
        assert.is_same("Church-New", t.configured[#t.configured])
        assert.is_same(3, t.phymodes[#t.phymodes])
    end)

    it("joins all the same when the mode's code cannot load or fails", function()
        local t = setup(nil, "g")
        package.preload["my-wifi-mode"] = function() error("not enough memory") end
        MyWifi.connect()
        assert.is_same("Church-New", t.configured[1])
        package.loaded["my-wifi-mode"] = nil
        package.preload["my-wifi-mode"] = function() return function() error("broken") end end
        t.failJoin()
        assert.is_same(2, #t.configured)
        assert.is_same({}, t.phymodes)
    end)
end)
