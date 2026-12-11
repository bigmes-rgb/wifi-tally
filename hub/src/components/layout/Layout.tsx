import React from 'react'
import { fade, makeStyles, Tooltip, useMediaQuery } from '@material-ui/core'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import EmojiObjectsOutlinedIcon from '@material-ui/icons/EmojiObjectsOutlined'
import FavoriteBorderIcon from '@material-ui/icons/FavoriteBorder'
import TuneIcon from '@material-ui/icons/Tune'
import BuildOutlinedIcon from '@material-ui/icons/BuildOutlined'
import UsbOutlinedIcon from '@material-ui/icons/UsbOutlined'
import SettingsOutlinedIcon from '@material-ui/icons/SettingsOutlined'
import ViewQuiltOutlinedIcon from '@material-ui/icons/ViewQuiltOutlined'
import AppUpdateNotice from '../AppUpdateNotice'
import { AppVersion } from '../AppVersion'
import AddPhoneButton from '../AddPhone'
import PreServiceCheck from '../PreServiceCheck'
import Dimmer from '../Dimmer'
import useSocketInfo from '../../hooks/useSocketInfo'
import useMixerInfo, { useMixerProblem } from '../../hooks/useMixerInfo'
import { useDimmer, useLightsOff, useMixerNameConfiguration } from '../../hooks/useConfiguration'
import useTallies from '../../hooks/useTallies'
import useChannels from '../../hooks/useChannels'
import useProgramPreview from '../../hooks/useProgramPreview'
import useLightHealth from '../../hooks/useLightHealth'
import useOtherHubs from '../../hooks/useOtherHubs'
import useHubInfo from '../../hooks/useHubInfo'
import Channel from '../../domain/Channel'
import { Tally } from '../../domain/Tally'
import { channelLabel, preServiceFindings, verdict } from '../../lib/preService'
import { orderTallies } from '../../lib/tallyOrder'
import { AMBER, BG, BLUE, DM, GREEN, LN, RED, S2, S3, TX } from './palette'

// the switchers, in the few letters a top bar has room for
export const MIXER_SHORT: Record<string, string> = {
  atem: "ATEM", obs: "OBS", vmix: "vMix", rolandV8HD: "V-8HD", rolandV60HD: "V-60HD",
  mock: "Mock", test: "Test", null: "No switcher",
}

// the page list keeps its icons only below this width (a small window, an OBS dock)
const RAIL_WIDTH = 900
const RAIL = `@media (max-width: ${RAIL_WIDTH - 0.05}px)`
const NARROW = "@media (max-width: 599.95px)"
const BAR = "#12151b"

const useStyles = makeStyles(theme => ({
  "@keyframes blink": { "0%, 100%": { opacity: 1 }, "50%": { opacity: 0.35 } },
  root: {
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    background: BG,
    color: TX,
    overflow: "hidden",
  },

  // ---- the top bar: who we are, what is on air, the switcher, and the tools for the service
  bar: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "10px 12px 10px 16px",
    minHeight: 60,
    background: BAR,
    borderBottom: "1px solid " + LN,
    flexShrink: 0,
    [NARROW]: { gap: 8, padding: "8px 6px 8px 12px", minHeight: 52 },
  },
  brand: { display: "flex", alignItems: "center", gap: 10, color: "inherit", textDecoration: "none", flexShrink: 0 },
  mark: {
    position: "relative",
    width: 30, height: 30, borderRadius: 8, flexShrink: 0,
    background: "linear-gradient(145deg, #5b8def, #2f4f8f)",
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  logo: { width: 18, height: 18, filter: "invert(1)", opacity: 0.95 },
  hubDot: {
    position: "absolute", right: -3, bottom: -3,
    width: 11, height: 11, borderRadius: 6, border: "2px solid " + BAR,
    background: GREEN,
  },
  hubDotOff: { background: RED, animation: "$blink 1.2s ease-in-out infinite" },
  brandText: { display: "flex", flexDirection: "column", lineHeight: 1.2 },
  brandName: { fontSize: "1.05rem", fontWeight: 700, letterSpacing: "0.02em", whiteSpace: "nowrap" },
  brandHub: { fontSize: "0.7rem", color: DM, whiteSpace: "nowrap", [NARROW]: { display: "none" } },
  sep: { width: 1, height: 32, background: LN, flexShrink: 0, [NARROW]: { display: "none" } },

  // on air and next, as the switcher has them: the two answers wanted at a glance, on every page
  live: { display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: "0 1 auto", [NARROW]: { display: "none" } },
  liveChip: {
    display: "flex", alignItems: "center", gap: 9, minWidth: 0,
    padding: "5px 12px", borderRadius: 8,
    border: "1px solid " + LN, background: S2,
  },
  liveProgram: { borderColor: fade(RED, 0.6), background: `linear-gradient(160deg, ${fade(RED, 0.34)}, ${fade(RED, 0.14)})` },
  livePreview: { borderColor: fade(GREEN, 0.5), background: `linear-gradient(160deg, ${fade(GREEN, 0.26)}, ${fade(GREEN, 0.1)})` },
  liveLabel: { display: "flex", alignItems: "center", fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.85, flexShrink: 0, whiteSpace: "nowrap" },
  liveDot: { display: "inline-block", width: 7, height: 7, borderRadius: 4, background: RED, marginRight: 6, animation: "$blink 1.6s ease-in-out infinite" },
  liveName: { fontSize: "0.9rem", fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 },
  liveQuiet: { fontSize: "0.85rem", color: DM, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },

  spacer: { flexGrow: 1 },
  mixer: {
    display: "inline-flex", alignItems: "center", gap: 7, flexShrink: 0,
    padding: "4px 11px 4px 9px", borderRadius: 14,
    fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.02em",
    background: S2, border: "1px solid " + LN, color: TX, whiteSpace: "nowrap", textDecoration: "none",
    "&:hover": { background: S3 },
  },
  mixerDot: { width: 7, height: 7, borderRadius: 4, background: GREEN },
  mixerDotOff: { background: RED },
  tools: { display: "flex", alignItems: "center", gap: 2, flexShrink: 0 },
  tool: {
    minWidth: 36, height: 34, padding: "0 9px !important", borderRadius: 8,
    border: "none !important", color: DM, background: "transparent",
    "&:hover": { background: S3, color: TX },
  },
  checkWrap: { position: "relative", display: "inline-flex" },
  checkDot: {
    position: "absolute", top: 5, right: 5, width: 8, height: 8, borderRadius: 4,
    border: "1.5px solid " + BAR, pointerEvents: "none",
  },

  // ---- the page list on the left, as the X70 Head window has it
  body: { flexGrow: 1, minHeight: 0, display: "flex" },
  nav: {
    width: 212,
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    padding: "14px 8px 8px",
    background: BAR,
    borderRight: "1px solid " + LN,
    overflowY: "auto",
    [RAIL]: { width: 60, padding: "10px 6px 6px" },
  },
  group: {
    padding: "16px 12px 6px",
    fontSize: "0.64rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#6b7686",
    "&:first-child": { paddingTop: 0 },
    [RAIL]: { padding: 0, margin: "8px 8px", height: 1, background: LN, fontSize: 0, "&:first-child": { display: "none" } },
  },
  item: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "9px 12px",
    margin: "1px 0",
    borderRadius: 8,
    color: "#aeb6c2",
    textDecoration: "none",
    fontSize: "0.88rem",
    fontWeight: 500,
    whiteSpace: "nowrap",
    transition: "background-color 120ms, color 120ms",
    "&:hover": { background: S2, color: TX },
    "&:focus-visible": { outline: "none", boxShadow: "0 0 0 2px " + BLUE },
    "& svg": { fontSize: "1.25rem", flexShrink: 0 },
    [RAIL]: { justifyContent: "center", padding: "10px 0" },
  },
  itemOn: {
    background: S2,
    color: TX,
    fontWeight: 600,
    "& svg": { color: BLUE },
    // a short bar at the left edge marks the page shown
    "&::before": { content: '""', position: "absolute", left: -8, top: 9, bottom: 9, width: 3, borderRadius: 2, background: BLUE },
    [RAIL]: { "&::before": { left: -6 } },
  },
  itemLabel: { flexGrow: 1, overflow: "hidden", textOverflow: "ellipsis", [RAIL]: { display: "none" } },
  itemCount: { fontSize: "0.72rem", color: DM, fontWeight: 600, [RAIL]: { display: "none" } },
  itemDot: {
    width: 8, height: 8, borderRadius: 4, flexShrink: 0,
    [RAIL]: { position: "absolute", top: 7, right: 10 },
  },
  navFoot: {
    marginTop: "auto",
    paddingTop: 12,
    display: "flex",
    "& button": { marginLeft: 4, color: DM },
    [RAIL]: { justifyContent: "center", "& button": { marginLeft: 0, fontSize: "0.62rem", padding: "4px 0", minWidth: 0 } },
  },

  main: {
    flexGrow: 1,
    minWidth: 0,
    overflowY: "auto",
    padding: "24px 28px 32px",
    [RAIL]: { padding: "18px 16px 24px" },
    [NARROW]: { padding: "12px 10px 20px" },
  },
}))

type NavItem = { to: string, label: string, icon: React.ElementType, testId: string, on: (path: string) => boolean }
const NAV: (NavItem | string)[] = [
  "Run",
  { to: "/", label: "Lights", icon: EmojiObjectsOutlinedIcon, testId: "nav-lights", on: p => p === "/" || p.startsWith("/tally/") },
  { to: "/health", label: "Health", icon: FavoriteBorderIcon, testId: "nav-health", on: p => p.startsWith("/health") },
  "Set up",
  { to: "/config", label: "Switcher & settings", icon: TuneIcon, testId: "nav-config", on: p => p.startsWith("/config") },
  { to: "/setup/light", label: "Build a light", icon: BuildOutlinedIcon, testId: "nav-build", on: p => p.startsWith("/setup/light") },
  { to: "/flasher", label: "Flasher", icon: UsbOutlinedIcon, testId: "nav-flasher", on: p => p.startsWith("/flasher") },
  { to: "/setup", label: "First-time setup", icon: SettingsOutlinedIcon, testId: "nav-setup", on: p => p.startsWith("/setup") && !p.startsWith("/setup/light") },
  "OBS",
  { to: "/obs", label: "Use in OBS", icon: ViewQuiltOutlinedIcon, testId: "nav-obs", on: p => p.startsWith("/obs") },
]

// the names of the lights on these inputs, else the inputs' own names
export function onInputs(ids: string[] | null, tallies: Tally[], channels: Channel[]): { words: string, any: boolean } {
  if (!ids || ids.length === 0) return { words: "Nothing", any: false }
  const lights = tallies.filter(t => t.isPatched() && ids.includes(t.channelId as string)).map(t => t.name)
  return { words: lights.length > 0 ? lights.join(", ") : ids.map(id => channelLabel(id, channels)).join(", "), any: true }
}

type LayoutProps = {
  testId: string // this makes it easy in tests to tell which page is shown
  children?: React.ReactNode
}

// Every page of the hub: the top bar, the page list at the left, and the page. It fits a window of its own as well as
// an OBS dock: narrow, the page list keeps its icons only.
const Layout = ({ testId, children }: LayoutProps) => {
  const classes = useStyles()
  const { pathname } = useLocation()
  const rail = useMediaQuery(`(max-width: ${RAIL_WIDTH - 0.05}px)`)
  const isHubConnected = useSocketInfo()
  const mixerConnected = useMixerInfo()
  const mixerProblem = useMixerProblem()
  const mixerName = useMixerNameConfiguration()
  const channels: Channel[] = useChannels() || []
  const tallies = orderTallies(useTallies() || [], channels)
  const [programs, previews] = useProgramPreview()
  const health = useLightHealth()
  const otherHubs = useOtherHubs()
  const hub = useHubInfo()
  const dimmer = useDimmer()
  const lightsOff = useLightsOff()

  const lightHealthList = health ? Array.from(health.values()) : undefined
  const checkStatus = verdict(preServiceFindings({ mixerConnected, mixerProblem, tallies, channels, otherHubs, programStamp: hub?.programStamp, dimmer, lightsOff, health: lightHealthList })).status
  const online = tallies.filter(t => t.isActive()).length
  const needLook = (lightHealthList || []).filter(h => h.status !== "ok")
  const healthColour = needLook.some(h => h.status === "problem") ? RED : needLook.length > 0 ? AMBER : null

  const switcherOn = mixerConnected === true
  const hasSwitcher = mixerName !== "null"
  const mixerWords = mixerName ? (MIXER_SHORT[mixerName] || mixerName) : undefined
  const program = onInputs(programs, tallies, channels)
  const preview = onInputs(previews, tallies, channels)

  return (<div className={classes.root} data-testid={`page-${testId}`}>
    <header className={classes.bar}>
      <RouterLink to="/" className={classes.brand} aria-label="ACC | Tally" data-testid="brand">
        <Tooltip title={isHubConnected ? "Connected to the hub" : "Lost the hub. Reconnecting…"}>
          <span className={classes.mark}>
            <img src="/favicon.svg" alt="" className={classes.logo} />
            <span className={[classes.hubDot, isHubConnected ? "" : classes.hubDotOff].join(" ")} data-testid="hub-connected" data-connected={!!isHubConnected} />
          </span>
        </Tooltip>
        <span className={classes.brandText}>
          <span className={classes.brandName}>ACC Tally</span>
          <span className={classes.brandHub}>{!isHubConnected ? "Hub disconnected" : hub?.hostname ? `Hub on ${hub.hostname}` : "Hub"}</span>
        </span>
      </RouterLink>
      <span className={classes.sep} />
      {isHubConnected && switcherOn && hasSwitcher && programs !== null
        ? <div className={classes.live} data-testid="hub-live">
          <span className={[classes.liveChip, program.any ? classes.liveProgram : ""].join(" ")} data-testid="hub-live-program">
            <span className={classes.liveLabel}>{program.any && <span className={classes.liveDot} />}On air</span>
            <span className={classes.liveName}>{program.words}</span>
          </span>
          <span className={[classes.liveChip, preview.any ? classes.livePreview : ""].join(" ")} data-testid="hub-live-preview">
            <span className={classes.liveLabel}>Next</span>
            <span className={classes.liveName}>{preview.words}</span>
          </span>
        </div>
        : <div className={classes.live}><span className={classes.liveQuiet} data-testid="hub-live-quiet">
          {!isHubConnected ? "Reconnecting to the hub…" : !hasSwitcher ? "No switcher chosen: the lights show blue" : `Waiting for the ${mixerWords || "switcher"}…`}
        </span></div>}
      <span className={classes.spacer} />
      {isHubConnected && mixerWords && <Tooltip title={!hasSwitcher ? "No switcher chosen. Choose one in Switcher & settings." : switcherOn ? `Following the ${mixerWords} switcher` : (mixerProblem || `The ${mixerWords} switcher is not connected`)}>
        <RouterLink to="/config" className={classes.mixer} data-testid="mixer-connected" data-connected={switcherOn && hasSwitcher}>
          <span className={[classes.mixerDot, switcherOn && hasSwitcher ? "" : classes.mixerDotOff].join(" ")} />{mixerWords}
        </RouterLink>
      </Tooltip>}
      <div className={classes.tools}>
        <AddPhoneButton compact className={classes.tool} />
        <span className={classes.checkWrap}>
          <PreServiceCheck compact className={classes.tool} />
          {checkStatus !== "ok" && <span className={classes.checkDot} style={{ background: checkStatus === "fail" ? RED : AMBER }} data-testid="hub-check-dot" />}
        </span>
        <Dimmer compact className={classes.tool} />
      </div>
    </header>
    <div className={classes.body}>
      <nav className={classes.nav} aria-label="Pages">
        {NAV.map(item => {
          if (typeof item === "string") return <div key={item} className={classes.group}>{item}</div>
          const on = item.on(pathname)
          const Icon = item.icon
          return <Tooltip key={item.to} title={item.label} placement="right" disableHoverListener={!rail} disableFocusListener={!rail} disableTouchListener={!rail}>
            <RouterLink to={item.to} className={[classes.item, on ? classes.itemOn : ""].join(" ")} aria-current={on ? "page" : undefined} aria-label={item.label} data-testid={item.testId}>
              <Icon />
              <span className={classes.itemLabel}>{item.label}</span>
              {item.to === "/" && tallies.length > 0 && <span className={classes.itemCount} data-testid="tallies-connected">{online}/{tallies.length}</span>}
              {item.to === "/health" && healthColour && <span className={classes.itemDot} style={{ background: healthColour }} data-testid="nav-health-dot" />}
            </RouterLink>
          </Tooltip>
        })}
        <div className={classes.navFoot}><AppVersion /></div>
      </nav>
      {children !== undefined && <main className={classes.main}>
        {/* a new version of ACC Tally, ready to install: first thing on every page */}
        <AppUpdateNotice />
        {children}
      </main>}
    </div>
  </div>)
}

const usePageStyles = makeStyles(theme => ({
  head: {
    display: "flex", alignItems: "flex-end", flexWrap: "wrap", gap: theme.spacing(1.5, 2),
    marginBottom: theme.spacing(2.5),
  },
  text: { flex: "1 1 260px", minWidth: 0 },
  title: { margin: 0, fontSize: "1.5rem", fontWeight: 700, letterSpacing: "0.005em", lineHeight: 1.2 },
  detail: { marginTop: 4, color: DM, fontSize: "0.9rem", lineHeight: 1.45 },
  actions: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: theme.spacing(1) },
}))

// a page's own title, a line under it, and what can be done on the page, at the right
export function PageHeader({ title, detail, actions, detailTestId }: { title: React.ReactNode, detail?: React.ReactNode, actions?: React.ReactNode, detailTestId?: string }) {
  const classes = usePageStyles()
  return <div className={classes.head}>
    <div className={classes.text}>
      <h1 className={classes.title}>{title}</h1>
      {detail && <div className={classes.detail} data-testid={detailTestId}>{detail}</div>}
    </div>
    {actions && <div className={classes.actions}>{actions}</div>}
  </div>
}

export default Layout
