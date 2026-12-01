--- Tells the hub how this light is doing, every 10 seconds: how long it has run since it last started, its free
--- memory and its Wi-Fi signal. With the boot line (my-app.lua: why it started) and the Wi-Fi line (my-wifi.lua:
--- why it lost the network), the hub tells why a light went away: its power, its Wi-Fi, or a crash.
--- It also lets a lonely light rest: after 2 minutes without a word from a hub (ACC Tally closed, or the room used
--- without it) the light goes dark instead of blinking blue at the camera operator, and keeps looking quietly. The
--- first word from a hub lights it again. A light just switched on blinks blue for those 2 minutes, so setting one
--- up still shows what it is doing.
--- Loaded once by my-app.lua, only when the program runs from the flash, where its code takes no RAM.
--- Returns the function that sends one report, and the one that checks whether to rest.

local send = function()
    if not MyTally:isReady() then return end
    MyTally:send(string.format('health "%s" %d %d %d', MySettings:name(), tmr.time(), node.heap(), wifi.sta.getrssi() or 0))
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
