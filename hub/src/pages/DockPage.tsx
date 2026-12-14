import { Button, createTheme, IconButton, makeStyles, ThemeProvider, Tooltip, Typography } from '@material-ui/core'
import { myThemeOptions } from '../components/layout/MyTheme'
// lets the theme below style the Alert from @material-ui/lab
import type {} from '@material-ui/lab/themeAugmentation'
import ChevronRightIcon from '@material-ui/icons/ChevronRight'
import ErrorIcon from '@material-ui/icons/Error'
import PowerSettingsNewIcon from '@material-ui/icons/PowerSettingsNew'
import SyncProblemIcon from '@material-ui/icons/SyncProblem'
import WarningIcon from '@material-ui/icons/Warning'
import MoreVertIcon from '@material-ui/icons/MoreVert'
import PhoneIphoneIcon from '@material-ui/icons/PhoneIphone'
import React, { useEffect, useRef, useState } from 'react'
import AppUpdateNotice from '../components/AppUpdateNotice'
import { AppVersion } from '../components/AppVersion'
import AddPhoneButton from '../components/AddPhone'
import Dimmer from '../components/Dimmer'
import DockLogDialog from '../components/dock/DockLogDialog'
import DockHealthDialog from '../components/dock/DockHealthDialog'
import DockHubMenu, { openHub } from '../components/dock/DockHubMenu'
import { HealthBadge, SignalBars } from '../components/health/LightHealthView'
import useLightHealth from '../hooks/useLightHealth'
import DockTallyMenu, { DockMenuAnchor } from '../components/dock/DockTallyMenu'
import RenameTally from '../components/RenameTally'
import TallySettings from '../components/TallySettings'
import PreServiceCheck, { WALK_FLASH_MS } from '../components/PreServiceCheck'
import Channel from '../domain/Channel'
import { Tally } from '../domain/Tally'
import useChannels from '../hooks/useChannels'
import { useDimmer, useLightsOff, useMixerNameConfiguration, useSetupConfiguration } from '../hooks/useConfiguration'
import useHubInfo from '../hooks/useHubInfo'
import useMixerInfo, { useMixerProblem } from '../hooks/useMixerInfo'
import useOtherHubs from '../hooks/useOtherHubs'
import useProgramPreview from '../hooks/useProgramPreview'
import { socket } from '../hooks/useSocket'
import useSocketInfo from '../hooks/useSocketInfo'
import useTallies from '../hooks/useTallies'
import { channelLabel, preServiceFindings, verdict } from '../lib/preService'
import { orderTallies } from '../lib/tallyOrder'
import { AMBER, BG, GREEN, LN, RED, S2, S3 } from '../components/layout/palette'
import { MIXER_SHORT } from '../components/layout/Layout'

// The main theme sets its type for a desktop screen (about 18 px body text). A dock inside OBS is a few hundred
// pixels wide, and Windows' display scaling makes every pixel bigger again, so the dock and everything that opens
// from it (the check, the dimmer) is set small and dense: about 12.5 px body text, tighter dialogs and alerts.
// These are theme settings, not class names: under a second theme MUI's class names get a suffix.
const baseType = myThemeOptions.typography as Record<string, any>
// the main theme sets its headings in fixed sizes (up to 3rem), which the smaller base size would not reach
const heading = (variant: string, fontSize: string) => ({ ...(baseType[variant] || {}), fontSize })
// the dock's tighter spacing goes on top of the main theme's look (cards, buttons, messages), rule by rule
type Overrides = Record<string, Record<string, object>>
const mergeOverrides = (base: Overrides, extra: Overrides): Overrides => {
  const merged: Overrides = { ...base }
  Object.entries(extra).forEach(([component, rules]) => {
    merged[component] = { ...(base[component] || {}) }
    Object.entries(rules).forEach(([rule, style]) => { merged[component][rule] = { ...(base[component]?.[rule] || {}), ...style } })
  })
  return merged
}
export const dockTheme = createTheme({
  ...myThemeOptions,
  typography: {
    ...baseType,
    fontSize: 11,
    htmlFontSize: 16,
    h1: heading("h1", "1.05rem"),
    h2: heading("h2", "1rem"),
    h3: heading("h3", "0.95rem"),
    h4: heading("h4", "0.9rem"),
    h5: heading("h5", "0.85rem"),
    h6: heading("h6", "0.85rem"),
  },
  // added to the main theme's defaults (standard alerts, filled fields), not in their place
  props: {
    ...myThemeOptions.props,
    MuiSvgIcon: { fontSize: "small" },
    MuiButton: { size: "small" },
  },
  overrides: mergeOverrides(myThemeOptions.overrides as Overrides, {
    MuiDialogTitle: { root: { padding: "12px 14px 6px" } },
    MuiDialogContent: { root: { padding: "4px 14px" } },
    MuiDialogActions: { root: { padding: "8px 10px" } },
    MuiAlert: {
      root: { padding: "2px 10px" },
      icon: { padding: "5px 0", marginRight: 8, fontSize: 18 },
      message: { padding: "5px 0" },
    },
    MuiButton: { sizeSmall: { padding: "3px 8px" }, outlinedSizeSmall: { padding: "2px 7px" } },
    MuiTooltip: { tooltip: { fontSize: "0.7rem" } },
  }) as any,
})

// what a tile shows, from the light's state and the switcher's
export type TileState = "program" | "preview" | "idle" | "unpatched" | "unknown" | "missing" | "offline"

export function tileState(tally: Tally, programs: string[] | null, previews: string[] | null): TileState {
  if (!tally.isActive()) return "offline"
  if (tally.isMissing()) return "missing"
  if (!tally.isPatched()) return "unpatched"
  if (programs === null) return "unknown"
  if (tally.isIn(programs)) return "program"
  if (previews !== null && tally.isIn(previews)) return "preview"
  return "idle"
}

const surface = S2
const line = LN

const useStyles = makeStyles(theme => ({
  "@keyframes pulse": {
    "0%": { boxShadow: "0 0 0 0 rgba(255,255,255,0.75)" },
    "70%": { boxShadow: "0 0 0 7px rgba(255,255,255,0)" },
    "100%": { boxShadow: "0 0 0 0 rgba(255,255,255,0)" },
  },
  "@keyframes blink": { "0%, 100%": { opacity: 1 }, "50%": { opacity: 0.35 } },
  root: {
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    background: BG,
    color: theme.palette.text.primary,
    overflow: "hidden",
  },

  // the top bar: who we are, whether the hub and the switcher are there, and the tools
  bar: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 6px 6px 10px",
    minHeight: 40,
    background: "#12151b",
    borderBottom: "1px solid " + line,
    flexShrink: 0,
  },
  brand: { display: "flex", alignItems: "center", gap: 7, minWidth: 0, flexShrink: 1 },
  mark: {
    position: "relative",
    width: 20, height: 20, borderRadius: 6, flexShrink: 0,
    background: "linear-gradient(145deg, #5b8def, #2f4f8f)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 11, fontWeight: 700, color: "#fff", letterSpacing: 0,
  },
  logo: { width: 13, height: 13, filter: "invert(1)", opacity: 0.95 },
  // the hub's connection: a dot on the mark
  dot: {
    position: "absolute", right: -3, bottom: -3,
    width: 9, height: 9, borderRadius: 5, border: "2px solid #12151b",
    background: GREEN,
  },
  dotOff: { background: RED, animation: "$blink 1.2s ease-in-out infinite" },
  title: { fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 },
  mixer: {
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "1px 7px 1px 6px", borderRadius: 10,
    fontSize: "0.64rem", fontWeight: 600, letterSpacing: "0.02em",
    background: "rgba(255,255,255,0.06)", color: theme.palette.text.secondary,
    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, flexShrink: 2,
  },
  mixerLink: {
    cursor: "pointer", border: "none", fontFamily: "inherit", outline: "none",
    "&:hover": { background: "rgba(255,255,255,0.12)", color: theme.palette.text.primary },
    "&:focus-visible": { boxShadow: "0 0 0 2px " + theme.palette.info.main },
  },
  mixerDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0, background: GREEN },
  mixerDotOff: { background: RED },
  spacer: { flexGrow: 1 },
  tools: { display: "flex", alignItems: "center", gap: 2, flexShrink: 0 },
  // the tools as quiet icon buttons; the brightness one keeps its own amber and red
  tool: {
    minWidth: 30, height: 28, padding: "0 7px !important", borderRadius: 7,
    border: "none !important", color: theme.palette.text.secondary,
    "&:hover": { background: "rgba(255,255,255,0.08)", color: theme.palette.text.primary },
  },
  checkWrap: { position: "relative", display: "inline-flex" },
  checkDot: {
    position: "absolute", top: 4, right: 4, width: 7, height: 7, borderRadius: 4,
    border: "1.5px solid #12151b", pointerEvents: "none",
  },

  body: {
    flexGrow: 1,
    minHeight: 0,
    overflowY: "auto",
    padding: 6,
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },

  // what needs attention, as a card that opens the pre-service check
  strip: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "5px 6px 5px 9px",
    borderRadius: 7,
    fontSize: "0.72rem",
    lineHeight: 1.3,
    cursor: "pointer",
    userSelect: "none",
    flexShrink: 0,
    "& > span": { flexGrow: 1, minWidth: 0 },
    "& svg": { flexShrink: 0 },
  },
  stripFail: { background: "rgba(255,93,82,0.16)", border: "1px solid rgba(255,93,82,0.55)", color: "#ffb0a8", "& svg": { color: RED } },
  stripWarn: { background: "rgba(255,179,71,0.13)", border: "1px solid rgba(255,179,71,0.5)", color: "#ffd9a0", "& svg": { color: AMBER } },
  stripChevron: { opacity: 0.7 },
  // all lights switched off: said plainly, with the way back
  offCard: {
    display: "flex", alignItems: "center", gap: 8,
    padding: "4px 5px 4px 9px", borderRadius: 7, flexShrink: 0,
    fontSize: "0.72rem", lineHeight: 1.3,
    background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.16)",
    "& > span": { flexGrow: 1, minWidth: 0 },
  },
  offButton: { flexShrink: 0, background: RED, color: "#fff", boxShadow: "none", "&:hover": { background: "#e04a40", boxShadow: "none" } },


  // one line per light, so a short dock shows many; a wide dock (a strip under the preview) gets several columns
  list: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gridAutoRows: "min-content",
    gap: 3,
    alignContent: "start",
    transition: "opacity 200ms",
  },
  listOff: { opacity: 0.45 },
  row: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: 6,
    minHeight: 30,
    padding: "1px 2px 1px 12px",
    borderRadius: 6,
    cursor: "pointer",
    userSelect: "none",
    background: surface,
    border: "1px solid " + line,
    transition: "background-color 150ms, border-color 150ms, transform 80ms",
    outline: "none",
    "&:hover": { background: S3 },
    "&:active": { transform: "scale(0.99)" },
    "&:focus-visible": { boxShadow: "0 0 0 2px " + theme.palette.info.main },
    // the stripe on the left: the light's colour right now
    "&::before": {
      content: '""', position: "absolute", left: 4, top: 6, bottom: 6, width: 3, borderRadius: 2,
      background: "rgba(255,255,255,0.14)",
    },
  },
  program: {
    background: "linear-gradient(90deg, rgba(255,93,82,0.42), rgba(255,93,82,0.2))", borderColor: "rgba(255,93,82,0.65)",
    "&::before": { background: RED },
    "&:hover": { background: "linear-gradient(90deg, rgba(255,93,82,0.5), rgba(255,93,82,0.26))" },
  },
  preview: {
    background: "linear-gradient(90deg, rgba(76,208,138,0.32), rgba(76,208,138,0.14))", borderColor: "rgba(76,208,138,0.55)",
    "&::before": { background: GREEN },
    "&:hover": { background: "linear-gradient(90deg, rgba(76,208,138,0.4), rgba(76,208,138,0.2))" },
  },
  idle: {},
  unknown: { borderStyle: "dashed", borderColor: "rgba(255,255,255,0.18)" },
  unpatched: { borderStyle: "dashed", borderColor: "rgba(255,255,255,0.18)", color: theme.palette.text.secondary },
  missing: { background: "rgba(255,179,71,0.12)", borderColor: "rgba(255,179,71,0.5)", "&::before": { background: AMBER } },
  offline: { background: "transparent", color: theme.palette.text.secondary, "&::before": { background: "rgba(255,255,255,0.08)" } },
  flashing: { animation: "$pulse 0.9s ease-out infinite", borderColor: "#fff" },
  text: { flex: "1 1 auto", minWidth: 0, display: "flex", alignItems: "baseline", gap: 7 },
  name: {
    flex: "0 1 auto",
    minWidth: "3em",
    fontSize: "0.8rem",
    fontWeight: 700,
    lineHeight: 1.25,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  input: {
    flex: "0 10000 auto",
    minWidth: 0,
    fontSize: "0.66rem",
    lineHeight: 1.25,
    opacity: 0.65,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  // a small label at the end: what the light does now, when that is worth a word
  tag: {
    flexShrink: 0,
    padding: "1px 5px",
    borderRadius: 4,
    fontSize: "0.54rem",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    lineHeight: 1.4,
    border: "1px solid rgba(255,255,255,0.18)",
    color: theme.palette.text.secondary,
  },
  tagLive: { background: RED, borderColor: RED, color: "#fff" },
  tagNext: { background: GREEN, borderColor: GREEN, color: "#fff" },
  tagMissing: { borderColor: AMBER, color: AMBER },
  tagFlash: { background: "#fff", borderColor: "#fff", color: "#222" },
  phone: { flexShrink: 0, fontSize: "0.85rem", opacity: 0.6 },
  signal: { flexShrink: 0, display: "block" },
  // the light's menu; it does not flash the light, the rest of the row does
  more: {
    flexShrink: 0,
    padding: 3,
    borderRadius: 5,
    color: "inherit",
    "& svg": { fontSize: 17 },
    opacity: 0.55,
    "&:hover": { opacity: 1, background: "rgba(255,255,255,0.08)" },
  },

  hubLink: {
    padding: 0, border: "none", background: "none", font: "inherit", color: theme.palette.info.light,
    textDecoration: "underline", cursor: "pointer",
  },
  empty: {
    margin: "auto",
    padding: theme.spacing(3, 2),
    textAlign: "center",
    fontSize: "0.78rem",
    color: theme.palette.text.secondary,
    maxWidth: 260,
  },

  foot: {
    display: "flex", alignItems: "center", gap: 8,
    padding: "2px 10px 2px 4px",
    minHeight: 22,
    borderTop: "1px solid " + line,
    fontSize: "0.62rem",
    color: theme.palette.text.secondary,
    flexShrink: 0,
    "& > span:last-child": { marginLeft: "auto" },
  },
  count: { whiteSpace: "nowrap", fontWeight: 600 },
  hint: { opacity: 0.7, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 },

  // a narrow dock: the mark says who we are, the room goes to the switcher's name and the tools
  "@media (max-width: 290px)": {
    title: { display: "none" },
    bar: { gap: 6, padding: "6px 4px 6px 8px" },
  },
  // a very narrow dock: the lights' names before their inputs
  "@media (max-width: 240px)": {
    tool: { minWidth: 26, padding: "0 4px !important" },
    input: { display: "none" },
    row: { gap: 4 },
  },
  // a very low dock: the essentials only
  "@media (max-height: 300px)": {
    foot: { display: "none" },
    body: { gap: 4, padding: 4 },
    strip: { padding: "3px 6px 3px 9px" },
    row: { minHeight: 26 },
  },
  // nothing to say: no gap either
  slot: { "&:empty": { display: "none" } },
}))

// the small label a row carries for what its light does now
const tagFor = (state: TileState): string | null => {
  switch (state) {
    case "program": return "live"
    case "preview": return "next"
    case "offline": return "offline"
    case "missing": return "missing"
    case "unpatched": return "no input"
    default: return null
  }
}

// The Tallies page made for a dock inside OBS: a narrow column or a wide strip, dark, readable from the booth at a
// glance. A card when something needs attention, which opens the pre-service check; then one line per light in the
// switcher's order, its name and input, with a stripe and a label for what it shows (LIVE, NEXT, offline…).
// The ⚙ at the top opens any page of the hub (its settings, building a light…) in a window of its own, and so does the
// switcher's name. Clicking a row flashes its light, to tell which is which; its ⋮ (or a right-click) has the rest:
// input, rename, settings, log, health, remove. Adding lights stays in the hub; a phone can be added from the top bar.
function DockPage() {
  const classes = useStyles()
  const rawTallies = useTallies()
  const channels: Channel[] = useChannels() || []
  const [programs, previews] = useProgramPreview()
  const isHubConnected = useSocketInfo()
  const mixerConnected = useMixerInfo()
  const mixerProblem = useMixerProblem()
  const mixerName = useMixerNameConfiguration()
  const otherHubs = useOtherHubs()
  const hub = useHubInfo()
  const dimmer = useDimmer()
  const lightsOff = useLightsOff()
  const setupState = useSetupConfiguration()
  const [openCheck, setOpenCheck] = useState(0)
  const [flashing, setFlashing] = useState<string | null>(null)
  // one light's menu (from its ⋮ or a right-click), and the dialog it opened
  const [menu, setMenu] = useState<{ name: string, type: string, anchor: DockMenuAnchor } | null>(null)
  const [dialog, setDialog] = useState<{ kind: "rename" | "settings" | "log" | "health", tally: Tally } | null>(null)
  const health = useLightHealth()
  const lightHealthList = health ? Array.from(health.values()) : undefined
  const flashTimer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current) }, [])
  const dialogGone = !!dialog && dialog.kind !== "rename" && !!rawTallies && !rawTallies.some(t => t.name === dialog.tally.name && t.type === dialog.tally.type)
  useEffect(() => { if (dialogGone) setDialog(null) }, [dialogGone])

  const tallies = orderTallies(rawTallies || [], channels)
  const findings = preServiceFindings({ mixerConnected, mixerProblem, tallies, channels, otherHubs, programStamp: hub?.programStamp, dimmer, lightsOff, health: lightHealthList })
  // Dimmed lights are not in the strip: the brightness button already turns amber, and an evening service may be
  // dimmed on purpose all the way through. The pre-service check still lists it.
  // (switched off is another matter: that stops the lights, and the strip says so)
  const stripFindings = findings.filter(f => f.id !== "brightness" || f.status === "fail")
  const summary = verdict(stripFindings)
  const attention = stripFindings.filter(f => f.status !== "ok")
  const worst = stripFindings.find(f => f.status === "fail") || attention[0]
  const checkStatus = verdict(findings).status

  const flash = (tally: Tally) => {
    socket.emit('tally.highlight', tally.name, tally.type, WALK_FLASH_MS)
    setFlashing(tally.name)
    if (flashTimer.current) clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setFlashing(null), WALK_FLASH_MS)
  }

  // a light and a phone may share a name: a light is its name and its type
  const find = (name: string, type: string) => tallies.find(t => t.name === name && t.type === type)
  const menuTally = menu && find(menu.name, menu.type)
  const openMenu = (tally: Tally, anchor: DockMenuAnchor) => setMenu({ name: tally.name, type: tally.type, anchor })
  // dialogs show the light as it is now; one removed meanwhile closes its dialog, except a rename, whose light
  // comes back under its new name
  const liveDialogTally = dialog && find(dialog.tally.name, dialog.tally.type)
  const dialogTally = liveDialogTally || (dialog?.kind === "rename" ? dialog.tally : null)

  const online = tallies.filter(t => t.isActive()).length
  const mixerWords = mixerName ? (MIXER_SHORT[mixerName] || mixerName) : undefined
  const switcherOn = mixerConnected === true
  const hasSwitcher = mixerName !== "null"

  return <ThemeProvider theme={dockTheme}><div className={classes.root} data-testid="dock">
    <div className={classes.bar}>
      <div className={classes.brand}>
        <Tooltip title={isHubConnected ? "Connected to ACC Tally" : "Lost ACC Tally. Reconnecting…"}>
          <span className={classes.mark}><img src="/favicon.svg" alt="" className={classes.logo} /><span className={[classes.dot, isHubConnected ? "" : classes.dotOff].join(" ")} data-testid="dock-hub" data-connected={isHubConnected} /></span>
        </Tooltip>
        <span className={classes.title}>ACC Tally</span>
      </div>
      {isHubConnected && mixerWords && <Tooltip title={`${!hasSwitcher ? "No switcher chosen: the lights show blue" : switcherOn ? `Following the ${mixerWords} switcher` : `The ${mixerWords} switcher is not connected`}. Click for the switcher settings.`}>
        <button type="button" className={[classes.mixer, classes.mixerLink].join(" ")} onClick={() => openHub("/config")} data-testid="dock-mixer" data-connected={switcherOn && hasSwitcher}>
          <span className={[classes.mixerDot, switcherOn && hasSwitcher ? "" : classes.mixerDotOff].join(" ")} />{mixerWords}
        </button>
      </Tooltip>}
      <span className={classes.spacer} />
      <div className={classes.tools}>
        <AddPhoneButton compact className={classes.tool} />
        <span className={classes.checkWrap}>
          <PreServiceCheck compact openSignal={openCheck} className={classes.tool} />
          {checkStatus !== "ok" && <span className={classes.checkDot} style={{ background: checkStatus === "fail" ? RED : AMBER }} />}
        </span>
        <Dimmer compact className={classes.tool} />
        <DockHubMenu className={classes.tool} />
      </div>
    </div>
    <div className={classes.body}>
      {!isHubConnected
        ? <div className={[classes.strip, classes.stripFail].join(" ")} data-testid="dock-strip" data-status="fail"><SyncProblemIcon fontSize="small" /><span>Hub disconnected. Reconnecting…</span></div>
        : worst && <div className={[classes.strip, worst.status === "fail" ? classes.stripFail : classes.stripWarn].join(" ")} onClick={() => setOpenCheck(n => n + 1)} data-testid="dock-strip" data-status={worst.status} role="button" tabIndex={0}
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setOpenCheck(n => n + 1) }}>
          {worst.status === "fail" ? <ErrorIcon fontSize="small" /> : <WarningIcon fontSize="small" />}
          <span>{worst.title}{attention.length > 1 ? ` · ${summary.title}` : ""}</span>
          <ChevronRightIcon fontSize="small" className={classes.stripChevron} />
        </div>}
      <div className={classes.slot}><AppUpdateNotice compact /></div>
      {isHubConnected && lightsOff && <div className={[classes.offCard].join(" ")} data-testid="dock-off">
        <PowerSettingsNewIcon fontSize="small" />
        <span><strong>All lights are off.</strong> The cameras show nothing.</span>
        <Button size="small" variant="contained" className={classes.offButton} onClick={() => socket.emit('config.change.lightsOff', false)} data-testid="dock-off-turn-on">Turn on</Button>
      </div>}
      {setupState?.needed
        ? <Typography className={classes.empty}>ACC Tally is not set up yet. <button type="button" className={classes.hubLink} onClick={() => openHub("/setup")} data-testid="dock-open-setup">Open the setup</button> to start.</Typography>
        : rawTallies === null
          ? null
          : tallies.length === 0
          ? <Typography className={classes.empty} data-testid="dock-empty">No lights yet. <button type="button" className={classes.hubLink} onClick={() => openHub("/setup/light")} data-testid="dock-build-light">Build one</button> in the hub, or add a phone with the button at the top.</Typography>
          : <>
            {/* lights switched off: the rows still follow the switcher, faded, since the lights themselves are dark */}
              <div className={[classes.list, lightsOff ? classes.listOff : ""].join(" ")} data-testid="dock-list" data-off={!!lightsOff}>
                {tallies.map(tally => {
                  const state = tileState(tally, programs, previews)
                  const isFlashing = flashing === tally.name
                  const tag = isFlashing ? "flash" : tagFor(state)
                  const tagClass = tag === "flash" ? classes.tagFlash : state === "program" ? classes.tagLive : state === "preview" ? classes.tagNext : state === "missing" ? classes.tagMissing : ""
                  return <Tooltip key={`${tally.type}-${tally.name}`} title="Click to flash this light" enterDelay={900}>
                    <div className={[classes.row, classes[state], isFlashing ? classes.flashing : ""].join(" ")} onClick={() => flash(tally)}
                      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flash(tally) } }}
                      onContextMenu={e => { e.preventDefault(); openMenu(tally, { position: { top: e.clientY, left: e.clientX } }) }}
                      data-testid={`dock-${tally.name}`} data-state={state} role="button" tabIndex={0}>
                      <span className={classes.text}>
                        <span className={classes.name}>{tally.name}</span>
                        {/* no input: its tag says so */}
                        {tally.isPatched() && <span className={classes.input}>{channelLabel(tally.channelId, channels)}</span>}
                      </span>
                      {/* a weak signal is said by the bars beside it; other trouble by its icon */}
                      {!tally.isWebTally() && !(health?.get(tally.name)?.kind === "signal" && tally.isActive()) && <HealthBadge health={health?.get(tally.name)} onColour={state === "program" || state === "preview"} />}
                      {/* its Wi-Fi, while it is there to say: a light that keeps dropping out shows why at a glance */}
                      {!tally.isWebTally() && tally.isActive() && health?.get(tally.name)?.rssi !== undefined && (() => {
                        const h = health!.get(tally.name)!
                        return <Tooltip title={`Wi-Fi signal: ${h.signal}, ${h.rssi} dBm. ⋮ › Health for more.`}>
                          <span className={classes.signal} data-testid={`dock-${tally.name}-signal`}><SignalBars rssi={h.rssi} size={13} onColour={state === "program" || state === "preview"} /></span>
                        </Tooltip>
                      })()}
                      {tally.isWebTally() && <Tooltip title="A phone"><PhoneIphoneIcon className={classes.phone} /></Tooltip>}
                      {tag && <span className={[classes.tag, tagClass].join(" ")}>{tag}</span>}
                      <IconButton size="small" className={classes.more} aria-label={`${tally.name} menu`} aria-haspopup="true"
                        onClick={e => { e.stopPropagation(); openMenu(tally, { el: e.currentTarget }) }} data-testid={`dockmenu-open-${tally.name}`}>
                        <MoreVertIcon fontSize="small" />
                      </IconButton>
                    </div>
                  </Tooltip>
                })}
              </div>
          </>}
    </div>
    <div className={classes.foot}>
      <AppVersion compact />
      {rawTallies !== null && tallies.length > 0 && <span className={classes.count} data-testid="dock-count">{online} of {tallies.length} lights on</span>}
      <span className={classes.hint}>Click a light to flash it · ⋮ for more</span>
    </div>
    {menuTally && <DockTallyMenu tally={menuTally} state={tileState(menuTally, programs, previews)} channels={channels} anchor={menu!.anchor}
      health={menuTally.isWebTally() ? undefined : health?.get(menuTally.name)}
      onClose={() => setMenu(null)} onFlash={flash} onOpen={(kind, tally) => setDialog({ kind, tally })} />}
    {dialogTally && dialog?.kind === "rename" && <RenameTally tally={dialogTally} open onClose={() => setDialog(null)} />}
    {dialogTally && dialog?.kind === "settings" && <TallySettings tally={dialogTally} open onClose={() => setDialog(null)} />}
    {dialogTally && dialog?.kind === "log" && <DockLogDialog tally={dialogTally} onClose={() => setDialog(null)} />}
    {dialogTally && dialog?.kind === "health" && <DockHealthDialog tally={dialogTally} health={health?.get(dialogTally.name)}
      onClose={() => setDialog(null)} onLog={() => setDialog({ kind: "log", tally: dialogTally })} />}
  </div></ThemeProvider>
}

export default DockPage
