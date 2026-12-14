--- A Wi-Fi mode under test. The hub's Health window can ask a light to join in 802.11g or 802.11b instead of
--- 802.11n, the mode it uses otherwise: the ESP8266 sends the older modes with more power and its slowest
--- speeds reach further, which may keep a light at the edge of the Wi-Fi on it. The light needs very little speed.
--- my-wifi-handover.lua saves the mode in the file "wifi-mode" and restarts the light; my-wifi.lua loads this
--- before each try to join, only while that file is there, and the light's health line (my-health.lua) tells
--- the hub the mode in use and the one asked for.
--- It can never strand the light: after 5 failed tries in a row (an access point that does not take the mode, or
--- cannot hear it) the light joins in 802.11n until it restarts, and says so.
--- Returns a function(failures): how many tries in a row failed since the light last got an address.

local FALL_BACK_AFTER = 5

return function(failures)
    -- dropped after each use: the light has little memory
    package.loaded["my-wifi-mode"] = nil
    local f = file.open("wifi-mode", "r")
    local want = f and (f:read() or ""):match("^%s*([bg])")
    if f then f:close() end
    _G.wifiModeWanted = want
    if want and failures >= FALL_BACK_AFTER and not _G.wifiModeFellBack then
        _G.wifiModeFellBack = true
        MyLog.warning("Could not join the Wi-Fi in 802.11" .. want .. " " .. failures .. " times in a row. Using 802.11n until the light restarts.")
    end
    local mode = wifi.PHYMODE_N
    if want and not _G.wifiModeFellBack then
        mode = want == "b" and wifi.PHYMODE_B or wifi.PHYMODE_G
    end
    wifi.setphymode(mode)
end
