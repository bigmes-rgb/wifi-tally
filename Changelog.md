# Upcoming

This is the `bigmes-rgb/wifi-tally` fork. Releases are published on this repository's
[Releases page](https://github.com/bigmes-rgb/wifi-tally/releases) instead of npmjs.com.

* [CHANGE] The lights keep their Wi-Fi radio awake. The ESP8266 otherwise sleeps between the access point's beacons,
  and on a weak link misses beacons and messages, drops off the Wi-Fi and blinks blue as if the hub had gone. Awake,
  it draws about 60 mA more. Lights get it with "Update lights".
* [BUGFIX] The Wi-Fi mode test could not be found: it showed only for a light that had a weak reading or lost its
  Wi-Fi since ACC Tally started. Every light's health now has "Wi-Fi mode: Normal · Try a longer range" as one line.
* [CHANGE] The Health page, calmer: it says first whether the lights are all right (in green, or what needs a look
  in amber with "What to do"), then lists each light on one row with how it is, its Wi-Fi, its drop-outs and how
  long it has run. A row opens to the rest, set out in three parts: its Wi-Fi signal, the light, and what happened.
  The tips for a better signal and the Wi-Fi mode test are one tap away instead of filling every card, and only the
  latest few events show until "Show all". The dock's health window has the same layout.
* [FEATURE] A Wi-Fi mode test for a light that keeps dropping off the Wi-Fi: its health (⋮ › Health, or the Health
  page) offers Normal (802.11n), Longer range (802.11g) and Longest range (802.11b). The ESP8266 sends the older,
  slower modes with more power, and a light needs little speed. The light restarts to switch. If it cannot join in
  the mode 5 times in a row it goes back to Normal by itself until it restarts, and its health says so, so the test
  can never strand it. Lights need "Update lights" first. The start-up program stays within the memory of 0.9.11.
* [FEATURE] The hub from the OBS dock: the ⚙ at the top of the dock lists the hub's pages (the lights, health,
  switcher and settings, building a light, the flasher, the setup, using it in OBS) and opens the one you pick in a
  window of its own above OBS. One window: picking another page moves it there. The switcher's name at the top
  opens the switcher settings the same way, and so does "Build one" when there are no lights yet.
* [FEATURE] Each light's Wi-Fi signal where it is seen: four bars on its row in the OBS dock and with its dBm on its
  card in the hub. Its health (⋮ › Health, or the Health page) draws its signal over the last 10 minutes against
  good, fair and weak, so moving the light or the access point shows at once whether it helped, with what helps a
  light that keeps losing its Wi-Fi.
* [CHANGE] The OBS dock fits a narrow or short dock: its title gives way to the switcher's name instead of running
  under it, a very narrow dock keeps the lights' names before their inputs, a light's settings are set in the dock's
  smaller type, and the QR code for a phone is never squeezed to a dot.
* [CHANGE] The OBS dock says where ACC Tally's own update stands all the time, at the bottom left: a green dot when
  it is up to date, "downloading 40%" while a new version comes in, and "update ready" in blue once it is in, which
  a click turns into "Restart and update". The blue "Update ready" line under the top bar is a card like the dock's
  others. In the hub's narrow side bar the version no longer runs out of its column.
* [BUGFIX] Saving a light's new name or its settings sent them twice.
* [CHANGE] The OBS dock lists each light on one line (its name, then its input in grey), about 30 px tall
  instead of 47, so a short dock shows every light; the count of lights on moved to the bottom line. Dialogs opened
  from the dock (the pre-service check, rename, settings, log) keep the hub's look: sentence-case buttons and
  outlined messages.
* [BUGFIX] After the new look: the brightness button in the hub's top bar turns amber when dimmed and red when
  the lights are off again (it had gone grey), and its words read clearly in the dock; a light's log lines are
  tinted instead of painted, so they read on the dark page, and the page says "Log" rather than "undefined's Logs";
  the dock no longer says "No lights yet" while it reconnects, nor "no switcher" on every row; the setup's four steps,
  the board drop-downs and the OBS page's addresses fit a narrow window.
* [FEATURE] Run everything from OBS. The hub has a new look, the same as the X70 Head window in OBS: a top bar
  with the switcher and the tools for the service on every page, and the pages listed at the left (Lights, Health, Switcher & settings, Build a light, Flasher, First-time setup). Add the hub to OBS as a
  second custom browser dock and float it for a window of its own: the new "Use in OBS" page gives both docks'
  names and addresses, ready to copy, and the three steps. Narrow, the page list keeps its icons only, so it works
  as a dock too. The light cards, the dock and every dialog share the same colours. On air and next are said once,
  on the lights themselves (red and LIVE, green and NEXT): the dock no longer repeats them in two cards above.
* [FEATURE] ACC Tally starts with Windows, so the lights find their hub without anyone opening it. On from the
  first start of the installed app; "Start with Windows" in the tray menu turns it off.
* [FEATURE] Lights rest dark instead of blinking blue at the camera operators when nothing is happening:
  - a light that has not heard from a hub for 2 minutes (ACC Tally closed, or the room used without it) goes dark
    and keeps looking quietly; a light just switched on still blinks blue for those 2 minutes while it looks. Needs
    "Update lights" once.
  - with the switcher gone for 5 minutes (the service is over), the hub darkens the lights until it is back.
  - "All lights off", under the brightness button, darkens every light at once, for when another church uses the
    room and its cameras while ACC Tally runs. It stays off across restarts; the button turns red and says OFF,
    the Tallies page and the OBS dock say so, and the pre-service check fails with a "Turn on" button.
  Flashing a light to find it works in all three.
* [FEATURE] Light health: why a light went away, in plain words, with what to do. The hub works it out from what
  the light says when it comes back: "Lost power at 10:42, just as it lit up" (it restarted as if switched on, the
  moment its LEDs lit up), "Lost the Wi-Fi for 15 s: the Wi-Fi signal faded", "Its program crashed and restarted",
  or "Its messages did not arrive" (a busy network). Restarts the hub asked for, and short network blips, are not
  counted. A light that needs a look gets a small sign in the OBS dock and a line on its card; the dock's ⋮ has
  "Health…"; the new Health page lists every light with its Wi-Fi signal, how long it has run, its free memory and
  what happened; the pre-service check says it, and the hub's log keeps every line. The lights cannot measure their
  voltage (the firmware has no ADC), so power is read from how they restarted. The Wi-Fi signal and memory show once
  the lights run the new program: press "Update lights".
* [FEATURE] Add a phone as a tally light with a QR code. The director taps the phone icon in the OBS dock (or "Add a
  phone" on the Tallies page) and shows the code; the volunteer scans it, types the camera's name, taps Start. The
  phone goes full screen, keeps its screen on, and shows red on air, green next, with its name and input. The
  director sees it join in the dialog, and it is in the list like any light: flash, input, rename (at once, the
  phone follows), settings, log, remove (the phone says so, with "Join again"). A phone that scans again continues
  under its name with its input. A phone off the church Wi-Fi is told so.
* [FEATURE] The version that runs is shown: at the right of the page header (with a dot for where its update
  stands, and a click for "Check for updates") and small in the OBS dock's top bar.
* [CHANGE] A new version ready to install is now said at the top of every page, not only the Tallies page, and in
  the OBS dock as a blue line under the top bar instead of a small button.
* [FEATURE] Open pages and the OBS dock follow the hub on their own. When ACC Tally updates itself, they reload
  into the new version by themselves; no more reloading the dock by hand. (This starts with the pages loaded from
  0.9.34: reload the dock once after this update.)
* [BUGFIX] After the hub restarted, an open page or dock kept showing the switcher's state, the brightness and the
  other settings from before the restart, and the light program and "another hub" checks from before as well,
  until it was reloaded. It now asks for all of them again as soon as it reconnects, like it already did for the
  lights, the inputs and what is on air.
* [BUGFIX] ACC Tally's own update, from a review of 0.9.32: a page or dock that reconnects after the restart now
  hears the new state at once, instead of offering the update it just installed for up to 4 hours. "Restarting…"
  no longer carries over to the next update, and says so after 90 seconds if the restart never came. The tray and
  pages know from the start that the app can update itself. A fix published while an update waits now replaces
  it, so the restart installs the newest.
* [CHANGE] OBS dock: dimmed lights no longer put a yellow bar across the dock. The brightness button turns amber
  instead; the pre-service check still lists it.
* [BUGFIX] OBS dock: a light and a phone with the same name each get their own menu. A light's Settings or Log
  shows the light as it is now, and closes when the light is removed.
* [FEATURE] ACC Tally for Windows is now installed once (`acc-tally-<version>-setup.exe`, no administrator
  needed) and then keeps itself up to date: it looks for a new version when it starts and every 4 hours, downloads
  it in the background, and offers "Restart and update" on the Tallies page, in the OBS dock and in the tray. It
  never restarts by itself during a service; left alone, the update installs the next time ACC Tally closes. The
  portable exe is no longer built. Settings and lights carry over; Windows Firewall asks once more for the
  installed app.
* [FEATURE] Each light in the OBS dock has a ⋮ menu (also on a right-click): flash it, move it to another input,
  rename it, its settings, its log, and remove it once it is off the network. Adding lights stays on the full page.
* [BUGFIX] The OBS dock dropped the main theme's defaults, so its alerts and fields looked different from the
  desktop page, and its dialogs had headings the size of the desktop's.
* [CHANGE] The OBS dock lists the lights as slim rows instead of big tiles, so more fit, and a wide dock puts the
  rows side by side. Its type is smaller, and so is everything that opens from it: the pre-service check fits a
  narrow dock without scrolling, and its Flash buttons no longer push past the edge when the dock is narrow.
* [BUGFIX] "Update lights" failed on every light with "could not fetch it". The hub refused the light's request for
  the program (403) because of how the file's path was written inside the installed app, and said nothing about
  it. Every hub since 0.9.24 had this, so no light was ever updated over the network. The hub now serves the file,
  and logs it when a light asks and it cannot. A light that fails to load its update code says so in the hub's
  log too, instead of only on its USB console.
* [CHANGE] The app is now called ACC | Tally: the header, the page title, the Windows app and its tray, the
  messages, the docs. The Windows app is `acc-tally-<version>-win-x64-portable.exe`, and its log file moved to
  `%APPDATA%\ACC Tally\logs\main.log`. Nothing else moves: the hub's settings file, the lights and their
  settings stay as they are, and the portable app still unpacks to the same folder, so Windows Firewall's
  existing "allow" keeps working. The lights' own message about a second hub says ACC Tally after the next
  "Update lights".
* [BUGFIX] Inside a dock in OBS, the pre-service check and the brightness slider used the desktop's type size and
  looked huge. Everything that opens from the dock is set smaller now.
* [FEATURE] A view for a dock inside OBS, at /dock: one tile per light in the switcher's order, red on air,
  green on preview, a word in the corner when a light is offline, missing or on no input, and "no switcher"
  on every tile while the switcher is away. A line at the top says the one thing that needs attention most
  and opens the pre-service check; the check and the brightness sit in a slim bar as icons. Clicking a tile
  flashes that light. Works as a narrow column or a wide strip. The desktop page is unchanged. The Readme
  says how to add it as a custom browser dock in OBS.
* [FEATURE] Pre-service check: a button on the Tallies page opens one list of what must be true for the lights
  to work in a service: the switcher connected, every light on an input online, every light on its own
  input, only one vTally on the network, the lights' program current, the lights at full brightness. Each
  line says what to do, and a dimmed room has a one-click fix. Below it, a walk test flashes each light white
  for three seconds, one after the other in the switcher's order, so whoever is in the room sees every
  camera's light respond; any light can be flashed on its own.
* [FEATURE] One brightness for all lights: a button in the Tallies page's toolbar with a slider, 10 to 100
  percent, on top of each light's own settings. For evening services; the button stays amber while the
  lights are dimmed, and the pre-service check points it out, so a dimmed room is not forgotten.
* [UI] A light's card shows the switcher input it stands for under its name, by the switcher's name for it
  where there is one ("Wide"), else by number ("Channel 2"), or "No input".
* [BUGFIX] "Install now" on a light from the original vTally stuck on the first of its files: the old light
  program runs in the board's working memory with under 6 kB left, and the upload needs room on the board. The
  install now sets the light's start file aside and restarts the board bare before uploading, then cleans up.
  Every install does this; it adds a few seconds. An install cut off in between leaves the light dark until
  the next "Install now", which the page offers because files are missing.
* [BUGFIX] An install whose files were all on the light and read back was still reported as failed when the
  light did not answer after its restart, and the page offered the same install again. Once every file is
  on the light, the install is done; a light that does not answer afterwards gets a warning saying where to
  look. A light whose strip lights up at start-up can pull its USB port down for a moment, which is what
  the hub log showed: Windows dropped the port each time the light program started.
* [UI] The Tallies page's notices about the light program are calmer and shorter: an outlined note with the
  lights as chips and the button beside them, one line per light with a status icon once an update is on its
  way, and a separate amber note for lights that need a USB install once. A light's card shows that as a slim
  band above its footer instead of squeezing it into the footer, which ran its words together.
* [FEATURE] Lights update over the network. A light tells the hub which build of the light program it
  runs; when the hub has a newer one, the Tallies page offers "Update lights". Each light fetches the
  program from the hub, restarts once, and comes back in a few seconds; the page shows each light's
  answer. A cut-off download leaves the light running what it has. Lights need "Install now" over USB
  once (0.9.24 or later) to learn this; the page marks those with "needs USB once". The hub serves the
  program at /tally/lfs.img.
* [FEATURE] The Tallies page lists the lights in the order of the switcher's inputs: the light on input 1
  first, then input 2, and so on. Lights on no input come last, by name. A light that is off keeps its
  place, so the page looks the same whether or not every light is on. Before, lights that were on came
  first and the rest went by name, so the order changed as lights came and went.
* [FEATURE] Two vTally hubs on one network made every light show up on one and go "missing" on the other,
  with nothing to say why: a light follows the first hub that answers it and talks to that one only. Hubs
  now announce themselves on the network (UDP port 7412), and the Tallies page warns in red as soon as
  another one is heard, naming the computer to close vTally on. The hub log says so too.
* [FEATURE] A finished light that keeps dropping off the hub can be watched over USB: in Build a light,
  "Plug it in", press "Watch what the light says". Everything the light prints while it runs shows on the
  page and goes into the hub's log file: why it started, Wi-Fi drops and their reasons, crashes. The light
  is not restarted. The report of step 5 ("On the network") goes into the log file as well now.
* [BUGFIX] A brand-new board plugged into the port where a light had just been built was taken for
  that light ("installing it again would not change anything") and the install was not offered. A board
  that prints the factory firmware after a checked install is another board; the page now says so and
  offers the install. "Check the other board" still works as before.
* [FEATURE] Lights can be renamed over the network: on the Tallies page, open a light's menu and
  choose "Rename". The light saves the name, restarts, and comes back under it; its channel and
  settings stay with it. Lights need "Install now" once to understand it; until then the page says
  the light could not save the name. The Tallies page shows the new name by itself, no reload needed.
* [BUGFIX] Lights went quiet a few minutes after "Install now" and only came back after a reset. The light
  program filled the board's working memory (under 6 kB was left, the hub log shows it), so the Wi-Fi ran
  out of room. The program now runs from the board's flash instead: "Install now" puts it there as well,
  the light loads it into the flash once and restarts, and from then on the program takes almost no
  working memory. If loading it into the flash fails, the light runs from its files as before and does
  not try again by itself; the hub then offers "Install now" once more, which is another try. The
  restart after the load shows up as "booted because of loading the program into the flash". Lights
  need "Install now" once to get this.
* [BUGFIX] A firmware install that had written the firmware and checked it was still reported as
  failed when the hub did not see the board restart ("The board did not restart"), and the page then
  offered the same install again. Once the firmware is written and checked, the install is done. The
  hub now notices the restart when the board prints something, when the board is unplugged and
  plugged back in (or Windows drops its port), or when you press Done on the "Press RST" card. It
  waits half a minute at most; it used to wait over two minutes while holding the USB port, so every
  other page hung on a spinner. The card now says: press RST once (not FLASH), or unplug the board
  and plug it back in.
* [BUGFIX] Reloading the page during a firmware install, or opening Build a light in a second
  window, showed only a spinner for minutes, and the request to press RST was lost. The install now
  belongs to the hub, not to the page: every page shows it as it goes, a reloaded page goes back to
  "Plug it in" and shows it (with your choices at step 1 kept), the dialog can be hidden but is never
  locked and can be shown again from the page, and pressing Install again while one runs joins it
  instead of queuing a second install. When it ends, the page asks for the board again on whichever
  step it is, so going Back during the install does not leave the advice from before it on screen.
  The Flasher page says when the hub is busy installing, too.
* [BUGFIX] The first check after an install now listens long enough for the board's first start (up
  to two and a half minutes from the end of the install, while it sets up its storage), even if the
  page was reloaded meanwhile: a reloaded page, or a second window, gets the answer of the check
  already under way instead of starting the wait over, and a check nobody waits for any more gives the
  USB port back. A check that finds no board (still being plugged back in) does not use up the wait.
  The check also finds the board when it comes back on another COM port after being unplugged (COM6
  became COM5), without mistaking another board that was plugged in all along for it, and a board
  that does not come back is reported as not plugged in rather than as silent.
* [BUGFIX] "The board keeps crashing and restarting: the firmware did not install cleanly. Install it
  again" sent you round in a circle. A board that prints NodeMCU's start-up message twice has working
  firmware, and something keeps restarting it: the light program on it, its settings, its power, or
  someone pressing RST. That now has its own message, and its remedy is the install, which erases the
  program. So does NodeMCU's own Lua "PANIC" message, and setting up its storage over and over;
  "keeps crashing" no longer claims that NodeMCU is not what crashes. After an install that was
  checked, the same problem leads to a different next step instead of the same install: unplug the
  board and plug it back in (asked once), then the LED wires, its USB cable and socket, then another
  board. That holds after the board answered once, too: a board that starts restarting when "Install
  now" has put the light program back is sent to its LEDs and their power, not round the install
  again. The hub remembers the install for 12 hours, also when vTally is closed and opened again.
  Plugged in another board? "Check the other board", now a button on the message itself, tells the
  hub, so the new board is offered the install; "Build another light" and a board that answers with
  another chip count as another board as well.
* [BUGFIX] On Windows, pressing RST while the hub was listening to a board (checking it, "Read the
  start-up message", watching it join the Wi-Fi) could start the board in flashing mode instead of
  running NodeMCU: the hub held the board's FLASH line low through its USB chip. Ports the hub opens
  only to listen now leave both lines alone.
* [FEATURE] The hub log now tells what happened to a board: one line for each check (the port, what
  the board did, the advice the page showed, then what the board printed, with Wi-Fi passwords
  hidden and the same output not repeated), one line for each step of a firmware install, how its
  restart was noticed and what the board printed first, ports that closed and why (also the port
  nodemcu-tool opens for "Install now", the wiring test and saving the name and Wi-Fi), and pages
  opened and closed. The "Connecting event" lines that filled a third of the log are gone. In the Windows
  app the log is `%APPDATA%\vtally-electron\logs\main.log`.
* [BUGFIX] "Install firmware" never restarted the board by itself, so every install stopped at
  "Press the RST button". esptool-js 0.7.0's restart only releases the reset line and never pulls
  it; the hub now does what esptool.py does.
* [BUGFIX] A board that "keeps crashing and restarting" was told to install the firmware again,
  which wrote only the firmware and left the rest of the board as it was: the light program and its
  settings, stored in the board's file system. When those made the board restart, they survived every
  install, so it crashed again: an endless loop. The install now erases the whole board first (up to
  a minute), as NodeMCU's own instructions do, which clears them. Build a light puts the program and
  settings back. (Correction: 0.9.15's notes also blamed old system and Wi-Fi radio settings near the
  end of the chip. On this firmware those are part of the firmware image itself, so every install
  already renewed them.)
* [BUGFIX] After 0.9.12's "Install now", saving to a light stopped at "Rebooting Tally to apply
  settings", and the light never stayed on the hub. The light program had grown too big for the
  board's small memory (from 19.8 to 22.8 kB). It is now 19.4 kB, smaller than in 0.9.11: the code
  that saves a new Wi-Fi from the hub is loaded only when one arrives, repeated code is gone, and the
  files are built without line numbers. 0.9.13 only got it to 21.6 kB. A test now fails if the light
  program grows past 0.9.11's size. The light also says how much memory is free when it starts; the
  hub log shows it. Lights need "Install now" once to get this.
* [FEATURE] Configuration → "Wi-Fi of the lights": changing the church's Wi-Fi name or password no
  longer means plugging every light in by USB. Send the new network to every light on the network
  first. Each saves it and keeps using the current network until that goes away, then joins the new
  one by itself; if it cannot (a typo, say), it goes back to the old one. The page shows which
  lights saved it and which were not reached. Lights need "Install now" once to get this.
* [FEATURE] With more than one board plugged in, Build a light and the Flasher page ask which one to
  use instead of silently taking the first.
* [BUGFIX] Build a light, step 5 restarted the light over and over. The check showed only while the
  light was away from the hub; when it dropped off (releasing the USB port can restart the board)
  the check came back and restarted it again. Step 5 now stays done once the light has reached the
  hub after a save.
* [BUGFIX] "Build another light" carried the last light's name, Wi-Fi and password over to the
  next board, with that name exempt from the "already used" check. Step 5 could then show success
  because the other light was the one online. What the wizard remembers is now tied to the board's
  chip id. The previous board's stored hardware no longer replaces the next light's choice either.
* [BUGFIX] A light built with no stage light read back with a stage RGB LED, so testing it again
  could never pass. The hub no longer writes a stage type when there is no stage light. A light
  saved before this keeps the old line until it is saved again. If the wiring test then announces
  a stage RGB LED you do not have, go back to step 1 and choose none.
* [BUGFIX] A Wi-Fi password, network name or light name containing "=" was silently ignored by the
  light, which then never joined the network. The light now splits each setting at its first "=".
  Lights need "Install now" once to get this.
* [BUGFIX] An empty hub.ip (what clearing "Hub IP" on the Flash page wrote), hub.port=0, or a hub.ip
  that is not an address made the light restart every time it joined the Wi-Fi. The light now
  treats an empty value as "find the hub", ignores bad values with a warning, and never restarts
  over a failed send. The Flash page leaves the line out when the field is emptied.
* [BUGFIX] The wiring diagram and pin table sent the strip's +5V to VIN, which is dead on LoLin
  boards while they run from USB. They now draw +5V to VU and GND to the G next to it, with a note
  for boards that have VIN only. The "strip stays dark" advice says VU too.
* [BUGFIX] In the Windows app, any unexpected error opened a box that froze the whole hub until
  someone clicked OK: the lights stopped getting updates, and the switcher and the page stopped too.
  Errors are now written to the log and the hub carries on. Only "vTally is already running" is
  still shown, and then the second copy quits.
* [BUGFIX] Unplugging a board while the hub was talking to it could freeze every USB step until
  vTally was restarted, or crash the hub. That covers installing firmware, reading the board, the
  wiring test and saving settings. Now:
  - A firmware install whose board is unplugged ends at once with "The board was unplugged during
    the install".
  - A port that is already gone no longer leaves the hub believing it is connected.
  - Every board job has a time limit.
  - Every Build-a-light step on the hub reports a failure to the page instead of leaving it waiting.
* [BUGFIX] Roland V-8HD:
  - A pulled USB cable is now noticed in about 1.5 s instead of 3 to 6 s, so the lights blink "unknown"
    about 3.5 s after it is pulled. (The 2 s promised for 0.9.10 counted only from when the hub
    noticed.)
  - The hub says "connected" only once the V-8HD has answered, not when its USB port opens.
  - While another program holds the V-8HD's port, each retry no longer leaks a MIDI handle.
* [BUGFIX] When the hub lost the switcher (switched off, unplugged, cable knocked, vMix closed), every
  light kept showing the switcher's last state, so the camera that was live stayed red for the whole
  outage. Now, 2 seconds after the switcher is lost, every patched light switches to the blue
  "unknown" blink until the switcher is back. A shorter blip changes nothing.
* [BUGFIX] Roland V-60HD and V-8HD settings were not sent back to the page after saving. Coming back
  to the form showed the old values, and saving again silently undid the change, for example
  returning the V-60HD to 127.0.0.1. They are now sent back like every other mixer's, and a test
  fails if a settings event is ever left out again.
* [BUGFIX] The Roland "Request Interval" accepted anything: 1 (meant as one second) sent the V-60HD 8
  requests per millisecond, and long values made a working V-8HD look unplugged. It now says it is in
  milliseconds and takes 100 to 2000 for the V-60HD and 50 to 1000 for the V-8HD.
* [BUGFIX] V-60HD:
  - It counted as "connected" the moment Save was pressed, and for any web page that answered, such
    as a mistyped router address. It now connects only once the switcher answers like a V-60HD, and
    otherwise says what is wrong.
  - Requests had no time limit: an unreachable switcher took about 21 seconds to notice on Windows,
    and requests piled up meanwhile. It now gives up after 2 seconds and asks one question per input
    at a time.
  - Replies arriving after switching to another mixer no longer bring back the V-60HD's old state.
* [BUGFIX] The wiring test failed lights whose board has no LED on D0, which is many boards,
  including the LoLin board it was found on. It asked whether "the small LED next to the USB socket"
  blinked, and read "No" as "the tally software is not running", even after the strip had just shown
  red, green and blue on cue. Next then stayed locked. The question is gone. It was never needed:
  every test colour goes through the tally program, and a board without that program answers the
  hub's first command with a Lua error naming it. The hub now recognises that answer and says
  "The tally software is not running on this light" by itself.
* [BUGFIX] A light that heard two hubs followed whichever spoke last, so it flickered between their
  states and printed "Found hub at …" for each, over and over. One computer on the network twice
  (cable and Wi-Fi) is enough to cause it. The light now stays with the first hub it hears, warns
  once that another hub is also sending, and moves on only if its own hub goes silent for 10 seconds.
  The flood also kept the light too busy to answer *Build a light*, which then called it a board
  without NodeMCU and offered to reinstall the firmware. The page now recognises a light hearing two
  hubs, names both addresses and says which case it is: this computer twice, or another computer
  running vTally. A light running its tally software that is slow to answer is no longer mistaken
  for one without firmware either. Found on a real board.
* [BUGFIX] *Build a light* only looked for boards with a CH340 or CP2102 chip and said "Did not find
  any connected device" for everything else. It now tries any USB serial port, preferring the known
  chips, and when it finds none it lists the ports the computer does see, so "Windows is not seeing
  the board" (cable, socket, driver) and "the board is there but unrecognised" are told apart.
* [BUGFIX] The wiring table, notes and guide said to power a NeoPixel strip from VIN. On LoLin-style
  boards VIN is dead while the board runs from USB; the strip then has no power, stays dark, and holds
  D4 low so the board does not even start. They now say VU on boards that have it, and warn that an
  unpowered strip stops the board starting. Found on a real board.
* [FEATURE] *Read the start-up message* on the "nothing answers" screen listens at 74880 baud while you
  press RST and translates the chip's own start-up line: starts normally, keeps restarting, started in
  flashing mode (D3 low), D4 held low (unpowered strip), or D8 held high.
* [FEATURE] Every firmware install is read back (MD5) and a bad write is reported as one.
* [BUGFIX] On boards whose automatic reset does not work (the ones that need FLASH and RST to install),
  the board stayed in flashing mode after *Install firmware* and the page waited minutes before saying
  "not saying anything". The install now listens for the board to restart; when it stays silent the
  install window says "Press the RST button on the board once" and carries on as soon as it does.
* [BUGFIX] Reading a board's info, running a command, listing files, uploading and downloading had no
  time limit (nodemcu-tool waits forever), so a board that stopped mid-reply could hold the USB port and
  freeze every later step. Each now gives up after a few seconds with a message.
* [FEATURE] The wiring test starts with a control: it blinks the small LED next to the board's USB
  socket and asks whether it blinks. No blink means the tally software is not running and the test
  says so, instead of blaming the wiring. It also says up front which lights and pins it will drive,
  so a step 1 left on the wrong light type is caught before testing.
* [CHANGE] A strip that stays dark while the board follows the hub gets the checks in order: data wire
  on the DIN end, shared GND, +5V on VIN, then the 3.3 V-signal test (power from 3V3 briefly) with the
  usual remedies.
* [CHANGE] The exact Lua the wiring test sends is pinned in tally/spec/fixtures and run through the
  real tally code by the Lua tests, so the hub and the tally software cannot drift apart unnoticed.
* [FEATURE] *On the network* (step 5 of Build a light) shows the light's own report while it is still
  on USB: settings read, Wi-Fi found, password accepted, address, hub found. When it stops it says
  why in words: network not seen (name or 5 GHz), password refused, another network than this
  computer's, or the hub not answering (Windows Firewall).
* [FEATURE] Before installing the tally software the hub checks that the light's firmware can run it
  (NodeMCU 3, float build, the modules it uses), so an existing light cannot be left dark. A light
  keeps its name and Wi-Fi when its firmware is reinstalled, and when going back a step to fix the
  password.
* [BUGFIX] After uploading, the hub restarted the board through the reset line, which some boards
  ignore, and could hang or crash if the board took more than 10 seconds to come back. It now
  restarts the board by command and waits for it with a limit.
* [BUGFIX] The Windows app unpacked to a new folder for every version, so Windows Firewall forgot its
  permission after each update and could silently block the lights. It now unpacks to the same folder.
* [CHANGE] Releases are published as soon as they are built; no draft to publish by hand.
* [CHANGE] Every build walks *Build a light* end to end in a browser against the pretend board, which
  now behaves like a real one (factory firmware, first start, Wi-Fi report). See
  `hub/e2e/build-a-light.js` and `docs/building-a-light.md`.
* [BUGFIX] After *Install firmware* reached 100 % the page said "nothing answers" and offered the install
  again. A freshly flashed board formats its storage on its first start and answers nothing for up to
  a couple of minutes. The page now says so and waits for it, then carries on by itself.
* [FEATURE] When a board does not answer, the hub listens to what it prints and says what that means:
  still setting up, keeps crashing (install again), running other firmware (install), or silent (press
  RST). What it printed is shown too.
* [BUGFIX] "Check again" could never recover once one check had timed out: nodemcu-tool leaves its reply
  listener queued and every later check failed with "concurreny error - receive listener already
  in-queue". The hub now nudges the board with a newline, which releases it.
* [BUGFIX] A failed firmware install blamed "serial noise or corruption" when the board had simply
  stopped answering; it now says that, and the tally-software dialog no longer opens during it.
* [FEATURE] *Build a light* draws the wiring for exactly what is selected: only the lights chosen, a
  strip with the number of pixels entered and where to cut it, an RGB LED with its common leg, and
  every wire from its board pin to its pad in the colour the pin table uses. The pin table is built
  from the same plan, so the two cannot disagree. *Print diagram and table* puts both on paper for
  the bench, and when the wiring test finds a fault it shows the drawing with the pins to check ringed.
  Replaces the four stock pictures, which showed a stage strip even when none was selected.
* [BUGFIX] The power note said a light needs "well under 200 mA". True for plain LEDs, not for strips:
  it now works out the current from the pixel count and asks for a 1 A charger.
* [BUGFIX] "Install firmware" stopped with "Could not auto-detect Flash size" on every ESP8266. The
  flashing library (esptool-js 0.7.0) programs the wrong SPI register on the ESP8266 when it asks
  the flash chip for its ID. The hub corrects that register map as soon as the chip is detected, and
  if the size still cannot be read it keeps the firmware image's own 1 MB setting instead of giving up.
* [BUGFIX] "Install firmware" in the Windows app failed at once with "Cannot find package
  'esptool-js'". The flashing library is an ES module and Node cannot import one from inside the
  packed app. The build now ships it as a plain bundle next to the flasher.
* [BUGFIX] When looking for the board failed outright (e.g. the serial driver could not load), the
  error was lost on the way to the browser and the page looked like "no ports". The error is shown.
* [BUGFIX] The Roland V-8HD connection tried once at start-up and gave up. If the switcher was off,
  unplugged, or its MIDI port was held by the Roland remote software at that moment, the hub stayed
  disconnected until restarted. It now keeps looking every few seconds, reconnects on its own, notices
  when the switcher stops answering, and the Tallies page says *why* it is not connected.
* [BUGFIX] Starting a second vTally while one is running showed a wall of stack trace. It now says
  "vTally is already running" and what to do.
* [FEATURE] The hub installs the NodeMCU firmware on a board straight from the box, over USB, from
  *Build a light*. No separate flashing tool any more. Uses Espressif's esptool-js with the same
  settings as NodeMCU PyFlasher (DIO, 40 MHz, size detected).
* [FEATURE] *Build a light*: one page takes a bare board to a tested light on the network. Say what is
  soldered on (RGB LED with common + or −, NeoPixel strip, optional stage light) and get the exact pin
  table for it; plug it in; **wiring test** — the hub lights each colour through the USB cable and asks
  what you see, then tells you which wire to move, or corrects the common-pin and pixel-order settings
  itself; name and Wi-Fi; then it waits until the light reports in. The tally software gained a test
  mode for this (`_G.testMode`), so update the lights' software to use the wiring test.
* [BUGFIX] Saving settings to a light over USB refused to run without a hub IP, although the IP has been
  optional since the lights learned to find the hub themselves. The wizard's *Save to the light* hit this.
* [FEATURE] Setup wizard. A hub that has never been configured opens with it; afterwards it lives under
  *Setup* in the menu. It walks through the video switcher, shows the hub's own network addresses, and
  sets up lights one after another: plug a board in via USB, install the tally software if needed, type a
  name and the Wi-Fi, done. No addresses to type in. *Add a light* on the Tallies page jumps straight to
  that step.
* [BUGFIX] Asking for the USB-connected tally crashed the hub when it was started without the tally
  software bundle next to it. It now reports that the bundle is missing instead.
* [FEATURE] Tallies find the hub on their own. `hub.ip` in `tally-settings.ini` is now optional: without
  it the tally announces itself to the whole network and remembers whichever hub answers. If the hub's
  address changes, the tally notices within 10 seconds and searches again. Needs the tally software
  (`.lc` files) from this release on the tally.
* [FEATURE] A single GitHub Actions workflow builds the hub, the Windows desktop app and the
  tally firmware bundle, and attaches all three to a GitHub Release when a `v*` tag is pushed.
  The Electron wrapper from `wifi-tally/electron-dist` now lives in `electron/`.
* [FEATURE] The NodeMCU firmware binary shipped with v0.5.1 is checked in under `firmware/prebuilt/`,
  so a release no longer needs the firmware toolchain unless the firmware itself changes.

* [BUGFIX] Don't suggest vMix is connected until a hello message is received and tally subscription was acknowledged #85
* [BUGFIX] The logs where written with the path segment `vally-electron`, missing a `t` that is essential to our name. It is now fixed an the files are now:
  * **on Linux**: ~/.config/vtally-electron/logs/main.log
  * **on macOS**: ~/Library/Logs/vtally-electron/main.log
  * **on Windows**: %USERPROFILE%\AppData\Roaming\vtally-electron\logs\main.log

# v0.5.1

* [BUGFIX] Atem did not work when using the Electron distribution #78
* [FEATURE] Improved support when editing scenes in OBS #87 (Thanks, @Fuechschen)
* [FEATURE] When using the Electron distribution, logs are written to a file (please note that the path of the files is wrong in this release and called `vally` instead of `vtally` #93 ):
  * **on Linux**: ~/.config/vally-electron/logs/main.log
  * **on macOS**: ~/Library/Logs/vally-electron/main.log
  * **on Windows**: %USERPROFILE%\AppData\Roaming\vally-electron\logs\main.log

# v0.5.0

Code on the Tally did not change.

* [BREAKING] way of installation has changed. We ship platform specific executables now.
  See [Download Instructions](https://wifi-tally.github.io/download.html) for details.
* [FEATURE] support for Roland V-8HD and V-60HD. Thanks @JWandscheer #58
* [FEATURE] The project got a new name and a logo. Say hello to `vTally` and enjoy the new logo in the GUI.
* [FEATURE] experimental support to edit `tally-settings.ini` and flash the code from the Hub via USB
* [FEATURE] The hub automatically tries to restart in case it crashes. Consider this a safety net: It should never be necessary
  – if it is, please file an issue – but there might be cases where it helps.
* [FEATURE] All releases are published to [npmjs.com](https://www.npmjs.com/package/vtally)

# v0.4.2

A minor feature and maintenance release.

Code on the Tally did not change from `v0.4.1`.

* [ADDED] allow to dim operator light to 1% brightness #57
* [CHANGED] npm dependencies of the hub updated

# v0.4.1

A minor feature and bugfix release.

You only need to update the code on the Tally if you plan on using the new feature
that supports red-green-blue WS2812 light.

* [ADDED] the dim green light for the operator, that indicates the tally is working, can be turned off #50
* [ADDED] support WS2812 leds with red-green-blue order #52
* [CHANGED] npm dependencies of the hub updated
* [BUGFIX] add `init.lua` to the release package. For some reason it got lost along the way

# v0.4.0

**IMPORTANT**: Code on the Tally **HAS** changed. Tallies and the Hub will not be able to communicate
unless you also update the `.lc` files on the Tallies.

* [BREAKING] The protocol between Tally and Hub has been modified. The hub now sends specific information on what colors to show. This step was necessary because we reached the memory limit on NodeMCU with the newly added features.
* [ADDED] Tallies can use a pink-yellow color scheme to be better distinguishable for people with a red-green weakness (Protanopia, Deuteranopia)
* [ADDED] Tallies can be dimmed and the stage light can be turned off completely
* [ADDED] Tallies have an option to hide preview state on the stage light.
* [ADDED] All of the settings above can be changed for ALL Tallies or on a per-Tally basis.
* [ADDED] OBS support to only show on-air status when actually recording or streaming. The Tally Lights will show up as "in preview" when this is not the case.

# v0.3.0

A feature release.

Code on the Tally did not change. If you are doing an upgrade there is no need to
modify the Tallies.

* [ADDED] The Hub allows to turn any device with a browser into a Tally Light ("Web Tally")
* [CHANGED] We recommend updating Node.js to version `14`. The hub will still run with Node.js `12` in the foreseeable future though.
* [CHANGED] Documentation has been cleaned up and the Getting Started Guide has a different order now

# v0.2.1

* [BUGFIX] Tallies and their configuration are stored again

# v0.2.0

There have been numerous technical changes on the hub and the way the release
is built under the hood. One of the results is, that the release packages are now
significantly smaller. We made sure that nothing broke, but if you spot anything
please report it.

Code on the Tally did not change. If you are doing an upgrade there is no need to
modify the Tallies.

* [ADDED] Support for OBS added #27
* [CHANGED] the release size has been reduced significantly. This should speed up download and extraction by a magnitude
* [CHANGED] replaced the UI framework (from bootstrap to MaterialUI). There are some minor changes in the UI, but the general flow stayed the same
* [CHANGED] npm dependencies of the hub updated
* [OTHER] TravisCI, the service we used to build the release packages, has basically discontinued its Open Source support. So the release is now built with Github Actions. This is nothing that you would see when using the software, but still worth mentioning.

# v0.1.0

* [BREAKING] location where the hub stores its configuration has been changed from `hub/config.json` to `$HOME/.wifi-tally.json` #21
* [BREAKING] Pins for Stage Light have been moved from `D2-D4` to `D1-D3`
* [BREAKING] The firmware is no longer part of the repository and will be built on Travis. If you need a firmware for development, get it from the latest release. #25
* [BREAKING] The firmware needs to be updated as the `ws2812` module was added
* [FIXED] prevent hub from crashing on invalid message #19
* [FIXED] hub does boot even if the configuration is empty
* [ADDED] Support for vMix added #12
* [ADDED] the hub does not use generic channel names (like `Channel 1`) if the video mixer has a name configured
* [ADDED] the channel drop-down in the hub is limited to the number of channels supported by the video mixer
* [ADDED] the web page shows if it has lost connection to the hub and reloads #20
* [ADDED] allow the use of LEDs with common cathode #31
* [ADDED] allow the use of WS2812 strips, NeoPixel and the like #29
* [ADDED] better log if it looks as if Atem rejected a connection #16
* [CHANGED] use cross-env to allow hub to run on windows #18
* [CHANGED] npm dependencies of the hub updated
* [CHANGED] firmware version of the tally updated
* [CHANGED] tallies that are not patched in the hub now do not show the "video mixer not connected" error

# v0.1-alpha4

* [FIXED] Compiled `lc` files in the release are working again. #24
* [ADDED] The hub shows indications if the video mixer is connected. #15

# v0.1-alpha3

* [BREAKING] The tallies name is trimmed to `26` characters.
* [BREAKING] Pinout of the tally was changed. See updated documentation. #5
* [FIXED] Following links on the hub is now possible when using the web interface on the machine that runs the hub #1
* [FIXED] Tally sanitizes its hostname if it contains spaces or is longer than 32 characters
* [ADDED] Tally logs the boot reason when starting. This could help determine if the tally crashed (which it never does of course ;) ) or the wifi signal was lost
* [ADDED] Tally buffers up to 10 log messages if the hub is not available. This helps detecting issues once the wifi connection is re-established.
* [ADDED] A separate LED can be used for the operator light on the tally #2
* [ADDED] the operator light is dimly glowing green when everything is connected, but the camera is neither on preview nor program. #7
* [ADDED] the NodeMCU onboard LED indicates if the board is powered and the code started
* [ADDED] Tally indicates if the settings.ini is invalid by blinking blue #11
* [CHANGED] Tally reconnects faster to wifi (`200ms`) when auth timed out, because it indicates low signal strength
* [CHANGED] Logs are better categorized as info, warning and error
