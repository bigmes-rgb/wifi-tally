// ACC Tally starts with Windows, so the lights find their hub without anyone remembering to open it. On by default:
// the first time the installed app runs it asks Windows to start it at sign-in, and remembers that it did, so a
// person who switches it off in the tray menu keeps it off. Updates keep the same path, so the entry stays valid.
// Not for development runs or the old portable exe, whose path changes every time.
const { app } = require('electron')
const fs = require('fs')
const path = require('path')
const log = require('electron-log')

const choiceFile = () => path.join(app.getPath('userData'), 'start-with-windows.json')

const supported = () => app.isPackaged && process.platform === 'win32' && !process.env.PORTABLE_EXECUTABLE_DIR

const startsWithWindows = () => supported() && app.getLoginItemSettings().openAtLogin

const setStartWithWindows = (on) => {
    if (!supported()) return
    app.setLoginItemSettings({ openAtLogin: on })
    try { fs.writeFileSync(choiceFile(), JSON.stringify({ openAtLogin: on })) } catch (e) { log.warn(`Could not save the start-with-Windows choice: ${e.message}`) }
    log.info(on ? "ACC Tally starts with Windows" : "ACC Tally no longer starts with Windows")
}

// the first run turns it on; after that, the person's choice stands
const applyDefault = () => {
    if (!supported()) return
    if (fs.existsSync(choiceFile())) return
    setStartWithWindows(true)
}

module.exports = { supported, startsWithWindows, setStartWithWindows, applyDefault }
