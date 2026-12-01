-- my-health.lua: every 10 seconds the light tells the hub how long it has run, its free memory and its Wi-Fi signal

local function board(opts)
    opts = opts or {}
    local sent, alarms = {}, {}
    _G.MyTally = {
        isReady = function() return opts.ready ~= false end,
        send = function(_, data) table.insert(sent, data) end,
    }
    _G.MySettings = { name = function() return "Cam 1" end }
    _G.node = { heap = function() return 23456 end }
    _G.wifi = { sta = { getrssi = function() return opts.rssi end } }
    _G.tmr = {
        ALARM_AUTO = "auto",
        time = function() return opts.uptime or 3725 end,
        create = function() return { alarm = function(_, ms, kind, fn) table.insert(alarms, { ms = ms, kind = kind, fn = fn }) end } end,
    }
    local send = dofile("src/my-health.lua")
    return { sent = sent, alarms = alarms, send = send }
end

describe("the light's health report", function()
    it("goes to the hub every 10 seconds, with uptime, free memory and Wi-Fi signal", function()
        local b = board({ rssi = -67 })
        assert.are.equal(1, #b.alarms)
        assert.are.equal(10000, b.alarms[1].ms)
        assert.are.equal("auto", b.alarms[1].kind)
        b.alarms[1].fn()
        assert.are.same({ 'health "Cam 1" 3725 23456 -67' }, b.sent)
    end)

    it("says 0 for the signal while the light has no Wi-Fi, which the hub reads as unknown", function()
        local b = board({ rssi = nil })
        b.send()
        assert.are.same({ 'health "Cam 1" 3725 23456 0' }, b.sent)
    end)

    it("says nothing while it cannot reach the network", function()
        local b = board({ ready = false, rssi = -50 })
        b.send()
        assert.are.same({}, b.sent)
    end)
end)
