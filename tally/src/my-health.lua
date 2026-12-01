--- Tells the hub how this light is doing, every 10 seconds: how long it has run since it last started, its free
--- memory and its Wi-Fi signal. With the boot line (my-app.lua: why it started) and the Wi-Fi line (my-wifi.lua:
--- why it lost the network), the hub tells why a light went away: its power, its Wi-Fi, or a crash.
--- Loaded once by my-app.lua, only when the program runs from the flash, where its code takes no RAM.
--- Returns the function that sends one report.

local send = function()
    if not MyTally:isReady() then return end
    MyTally:send(string.format('health "%s" %d %d %d', MySettings:name(), tmr.time(), node.heap(), wifi.sta.getrssi() or 0))
end
tmr.create():alarm(10000, tmr.ALARM_AUTO, send)
return send
