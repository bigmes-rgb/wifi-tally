--- Tells the hub how this light is doing, every 10 seconds: how long it has run since it last started, its free
--- memory, its Wi-Fi signal, and its Wi-Fi mode while one is under test (my-wifi-mode.lua). With the boot line
--- (my-app.lua: why it started) and the Wi-Fi line (my-wifi.lua: why it lost the network), the hub tells why a light
--- went away: its power, its Wi-Fi, or a crash.
--- It also lets a lonely light rest: after 2 minutes without a word from a hub (ACC Tally closed, or the room used
--- without it) the light goes dark instead of blinking blue at the camera operator, and keeps looking quietly. The
--- first word from a hub lights it again. A light just switched on blinks blue for those 2 minutes, so setting one
--- up still shows what it is doing.
--- Loaded once by my-app.lua, only when the program runs from the flash, where its code takes no RAM.
--- Returns the function that sends one report, and the one that checks whether to rest.

-- The radio stays awake. Left to itself the ESP8266 sleeps between the access point's beacons ("modem sleep"); on a
-- weak link it then misses beacons and messages, drops off the Wi-Fi ("BEACON_TIMEOUT") and shows the hub as lost.
-- Awake it draws some 60 mA more, nothing beside its LEDs. Set here, not in my-wifi.lua: the start-up program has no
-- bytes to spare (spec/memory_spec.lua), and every light updated over the network runs from the flash, where this
-- module loads once before the light first joins the Wi-Fi.
wifi.sleeptype(wifi.NONE_SLEEP)

local send = function()
    if not MyTally:isReady() then return end
    -- a Wi-Fi mode under test (my-wifi-mode.lua): the one in use, then the one asked for. Left out otherwise.
    local inUse = ({ "b", "g", "n" })[wifi.getphymode()] or "n"
    local wanted = _G.wifiModeWanted or "n"
    local mode = (inUse ~= "n" or wanted ~= "n") and (" " .. inUse .. " " .. wanted) or ""
    MyTally:send(string.format('health "%s" %d %d %d%s', MySettings:name(), tmr.time(), node.heap(), wifi.sta.getrssi() or 0, mode))
end
local REST_AFTER = 120 -- seconds without a hub
local quiet = 0
local rest = function()
    if MyTally:isConnected() then
        quiet = 0
        _G.resting = nil
        return
    end
    quiet = quiet + 10
    if quiet >= REST_AFTER and not _G.resting then
        _G.resting = true
        MyLed.static(0, 0, 0, 0, 0, 0)
    end
end
tmr.create():alarm(10000, tmr.ALARM_AUTO, function()
    send()
    rest()
end)
return send, rest
