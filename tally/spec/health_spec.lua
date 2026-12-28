-- my-health.lua: every 10 seconds the light tells the hub how long it has run, its free memory and its Wi-Fi signal

local function board(opts)
    opts = opts or {}
    local sent, alarms = {}, {}
    local shown = {}
    _G.MyTally = {
        isReady = function() return opts.ready ~= false end,
        isConnected = function() return opts.hub == true end,
        send = function(_, data) table.insert(sent, data) end,
    }
    _G.MyLed = { static = function(...) table.insert(shown, { ... }) end }
    _G.resting = nil
    _G.MySettings = { name = function() return "Cam 1" end }
    _G.node = { heap = function() return 23456 end }
    _G.wifi = { sta = { getrssi = function() return opts.rssi end }, getphymode = function() return opts.phymode or 3 end,
        NONE_SLEEP = 0, MODEM_SLEEP = 2, sleeptype = function(t) opts.sleeptype = t end }
    _G.wifiModeWanted = opts.wanted
    _G.tmr = {
        ALARM_AUTO = "auto",
        time = function() return opts.uptime or 3725 end,
        create = function() return { alarm = function(_, ms, kind, fn) table.insert(alarms, { ms = ms, kind = kind, fn = fn }) end } end,
    }
    local send, rest = dofile("src/my-health.lua")
    return { sent = sent, alarms = alarms, send = send, rest = rest, shown = shown, opts = opts }
end

describe("the light's radio", function()
    it("stays awake, so a weak link does not miss the access point's beacons and the hub's messages", function()
        local b = board({})
        assert.are.equal(0, b.opts.sleeptype)
    end)
end)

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

    it("adds the Wi-Fi mode in use and the one asked for while a mode is under test", function()
        local b = board({ rssi = -80, phymode = 2, wanted = "g" })
        b.send()
        assert.are.same({ 'health "Cam 1" 3725 23456 -80 g g' }, b.sent)
        -- it went back to 802.11n after failing to join in 802.11b
        b = board({ rssi = -80, phymode = 3, wanted = "b" })
        b.send()
        assert.are.same({ 'health "Cam 1" 3725 23456 -80 n b' }, b.sent)
        -- a mode left over from before, with none asked for: the hub shows it, so it can be set back
        b = board({ rssi = -80, phymode = 2 })
        b.send()
        assert.are.same({ 'health "Cam 1" 3725 23456 -80 g n' }, b.sent)
    end)

    it("says nothing while it cannot reach the network", function()
        local b = board({ ready = false, rssi = -50 })
        b.send()
        assert.are.same({}, b.sent)
    end)
end)

describe("a light with no hub", function()
    it("rests dark after 2 minutes without a word from a hub, and lights again at the first word", function()
        local b = board({ hub = false })
        -- 110 s: still looking, still blinking blue
        for _ = 1, 11 do b.rest() end
        assert.is_nil(_G.resting)
        assert.are.same({}, b.shown)
        -- 120 s: dark
        b.rest()
        assert.is_true(_G.resting)
        assert.are.same({ { 0, 0, 0, 0, 0, 0 } }, b.shown)
        -- and it stays dark without turning the LEDs off again and again
        b.rest()
        assert.are.equal(1, #b.shown)
        -- a hub answers: no longer resting (the hub's colours light it)
        b.opts.hub = true
        b.rest()
        assert.is_nil(_G.resting)
        -- and the 2 minutes start over the next time it is alone
        b.opts.hub = false
        for _ = 1, 11 do b.rest() end
        assert.is_nil(_G.resting)
    end)

    it("checks every 10 seconds, with its report", function()
        local b = board({ hub = false, rssi = -60 })
        for _ = 1, 12 do b.alarms[1].fn() end
        assert.is_true(_G.resting)
        assert.are.equal(12, #b.sent)
    end)
end)
