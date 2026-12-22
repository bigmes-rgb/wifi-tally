import { Button, Collapse, makeStyles, Tooltip, Typography } from '@material-ui/core'
import BugReportIcon from '@material-ui/icons/BugReport'
import CheckCircleIcon from '@material-ui/icons/CheckCircle'
import ExpandMoreIcon from '@material-ui/icons/ExpandMore'
import FlashOnIcon from '@material-ui/icons/FlashOn'
import MemoryIcon from '@material-ui/icons/Memory'
import SignalWifi1BarIcon from '@material-ui/icons/SignalWifi1Bar'
import SyncProblemIcon from '@material-ui/icons/SyncProblem'
import WifiOffIcon from '@material-ui/icons/WifiOff'
import React, { useEffect, useState } from 'react'
import { socket } from '../../hooks/useSocket'
import type { WifiMode } from '../../tally/CommandParser'
import type { Incident, LightHealthSummary } from '../../tally/LightHealth'
import ChipLikeButton from '../ChipLikeButton'
import { AIM, AMBER, DM, GREEN, levelFill, levelLine, levelText, LN, LN2, RED, S2, TX } from '../layout/palette'

const useStyles = makeStyles(theme => ({
  badge: { display: "inline-flex", flexShrink: 0, fontSize: "1rem" },
  problem: { color: theme.palette.error.light },
  watch: { color: theme.palette.warning.main },
  ok: { color: theme.palette.success.main },
  onColour: { color: "inherit", opacity: 0.95 },
  bars: { display: "inline-block", verticalAlign: "middle", flexShrink: 0 },
  // how it is: a tinted card with the one line and what to do
  callout: { display: "flex", alignItems: "flex-start", gap: theme.spacing(1.25), padding: theme.spacing(1.25, 1.5), borderRadius: 10, border: "1px solid" },
  calloutok: { background: levelFill(1), borderColor: levelLine(1), "& $calloutIcon": { color: levelText(1) } },
  calloutwatch: { background: levelFill(2), borderColor: levelLine(2), "& $calloutIcon": { color: levelText(2) } },
  calloutproblem: { background: levelFill(3), borderColor: levelLine(3), "& $calloutIcon": { color: levelText(3) } },
  calloutIcon: { fontSize: "1.25rem", flexShrink: 0, display: "flex", marginTop: 1 },
  headline: { fontWeight: 600 },
  advice: { color: theme.palette.text.secondary, marginTop: theme.spacing(0.25) },
  section: { marginTop: theme.spacing(2.5), "&:first-child": { marginTop: 0 } },
  sectionTitle: { fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: DM, marginBottom: theme.spacing(1) },
  signalNow: { display: "flex", alignItems: "center", gap: theme.spacing(1) },
  signalDbm: { fontWeight: 600, fontSize: "1.05rem" },
  signalWord: { color: DM, textTransform: "capitalize" },
  stats: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(92px, 1fr))", gap: theme.spacing(1) },
  stat: { padding: theme.spacing(1, 1.25), borderRadius: 8, background: S2 },
  statValue: { fontWeight: 600, fontSize: "1.05rem", lineHeight: 1.3 },
  statLabel: { color: DM, fontSize: "0.75rem" },
  events: { listStyle: "none", margin: 0, padding: 0 },
  event: { padding: theme.spacing(0.75, 0), borderTop: "1px solid " + LN, "&:first-child": { borderTop: 0, paddingTop: 0 } },
  eventAsked: { color: DM },
  eventAdvice: { color: theme.palette.text.secondary },
  none: { color: theme.palette.text.secondary },
  trace: { display: "block", width: "100%", maxWidth: 420, height: 44, marginTop: theme.spacing(1) },
  traceWords: { color: theme.palette.text.secondary, display: "block", marginTop: theme.spacing(0.25) },
  // a quiet button that opens more below it
  more: { padding: theme.spacing(0.25, 0.5), margin: theme.spacing(0.75, 0, 0, -0.5), minWidth: 0, fontWeight: 600, "& .MuiButton-endIcon": { marginLeft: 2, transition: "transform 150ms" } },
  moreOpen: { "& .MuiButton-endIcon": { transform: "rotate(180deg)" } },
  tipList: { margin: theme.spacing(0.5, 0, 0.75), paddingLeft: theme.spacing(2.25), "& li": { marginTop: theme.spacing(0.375) } },
  mode: { marginTop: theme.spacing(1.5), paddingTop: theme.spacing(1.5), borderTop: "1px solid " + LN },
  modeHead: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: theme.spacing(0.75, 1.5), justifyContent: "space-between" },
  modeNow: { display: "flex", alignItems: "center", gap: theme.spacing(1) },
  modeTag: { fontSize: "0.68em", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: AIM, border: `1px solid ${AIM}`, borderRadius: 4, padding: "0 5px", lineHeight: 1.5 },
  modeIntro: { color: theme.palette.text.secondary, marginTop: theme.spacing(1) },
  modeChoices: { display: "flex", flexWrap: "wrap", gap: theme.spacing(0.75), margin: theme.spacing(1, 0) },
  modeStatus: { display: "block", marginTop: theme.spacing(0.75) },
  modeok: { color: theme.palette.text.secondary },
  modetesting: { color: AIM },
  modewarn: { color: AMBER },
}))

const icons = {
  power: FlashOnIcon,
  crash: BugReportIcon,
  wifi: WifiOffIcon,
  network: SyncProblemIcon,
  signal: SignalWifi1BarIcon,
  memory: MemoryIcon,
}

// A small icon where a light needs a look: the kind of trouble, red when it is a problem, amber to watch. Nothing
// when it runs well. onColour: on a red or green row, in the row's own text colour.
export function HealthBadge({ health, onColour }: { health?: LightHealthSummary, onColour?: boolean }) {
  const classes = useStyles()
  if (!health || health.status === "ok" || !health.kind || health.kind === "asked" || health.kind === "away" || health.kind === "hub") return null
  const Icon = icons[health.kind]
  return <Tooltip title={health.headline}>
    <span className={[classes.badge, onColour ? classes.onColour : classes[health.status]].join(" ")} data-testid={`health-badge-${health.light}`} data-status={health.status} data-kind={health.kind} aria-label={health.headline}>
      <Icon fontSize="inherit" />
    </span>
  </Tooltip>
}

// how many of four bars a signal lights: -60 dBm and better all four, -67 three, -75 two, weaker one
export const signalBars = (rssi?: number) => rssi === undefined ? 0 : rssi >= -60 ? 4 : rssi >= -67 ? 3 : rssi >= -75 ? 2 : 1
const barColour = (lit: number) => lit >= 3 ? GREEN : lit === 2 ? AMBER : lit === 1 ? RED : LN2

// four bars, lit by the signal; grey when the light has not said (it needs "Update lights"). onColour: on a red or
// green row, white bars that still count
export function SignalBars({ rssi, size = 16, onColour, className }: { rssi?: number, size?: number, onColour?: boolean, className?: string }) {
  const classes = useStyles()
  const lit = signalBars(rssi)
  const colour = onColour ? "#fff" : barColour(lit)
  const off = onColour ? "rgba(255,255,255,0.3)" : LN2
  return <svg width={size} height={size} viewBox="0 0 16 16" className={[classes.bars, className || ""].join(" ")} aria-hidden data-bars={lit}>
    {[0, 1, 2, 3].map(n => <rect key={n} x={1 + n * 4} y={12 - n * 3.5} width={3} height={4 + n * 3.5} rx={0.6} fill={n < lit ? colour : off} />)}
  </svg>
}

// the signal over the last 10 minutes, a reading every 10 s, against the bands that make good (green), fair
// (amber) and weak (red): move the light or the access point and watch the line move
const TOP = -40, BOTTOM = -90
export function SignalTrace({ history }: { history: number[] }) {
  const classes = useStyles()
  if (history.length < 2) return null
  const w = 300, h = 44
  const y = (dbm: number) => Math.round((Math.min(TOP, Math.max(BOTTOM, dbm)) - TOP) / (BOTTOM - TOP) * h * 10) / 10
  const x = (n: number) => Math.round(n / (history.length - 1) * (w - 4) * 10) / 10 + 2
  const points = history.map((d, n) => `${x(n)},${y(d)}`).join(" ")
  const now = history[history.length - 1]
  const lowest = Math.min(...history)
  return <div data-testid="signal-trace">
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={classes.trace} role="img" aria-label={`Wi-Fi signal over the last minutes: now ${now} dBm, lowest ${lowest} dBm`}>
      <rect x={0} y={0} width={w} height={y(-67)} fill={GREEN} opacity={0.1} />
      <rect x={0} y={y(-67)} width={w} height={y(-75) - y(-67)} fill={AMBER} opacity={0.12} />
      <rect x={0} y={y(-75)} width={w} height={h - y(-75)} fill={RED} opacity={0.12} />
      <polyline points={points} fill="none" stroke={TX} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={x(history.length - 1)} cy={y(now)} r={2.6} fill={barColour(signalBars(now))} />
    </svg>
    <Typography variant="caption" className={classes.traceWords}>Last {Math.max(1, Math.round(history.length / 6))} min · now {now} dBm · lowest {lowest} dBm</Typography>
  </div>
}

// the last minutes as a small line for a list row, in the colour of the signal now
export function MiniTrace({ history, width = 64, height = 18, className }: { history: number[], width?: number, height?: number, className?: string }) {
  if (history.length < 2) return null
  const y = (dbm: number) => Math.round((Math.min(TOP, Math.max(BOTTOM, dbm)) - TOP) / (BOTTOM - TOP) * (height - 4) * 10) / 10 + 2
  const x = (n: number) => Math.round(n / (history.length - 1) * (width - 2) * 10) / 10 + 1
  const now = history[history.length - 1]
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden data-testid="mini-trace">
    <polyline points={history.map((d, n) => `${x(n)},${y(d)}`).join(" ")} fill="none" stroke={barColour(signalBars(now))} strokeWidth={1.5} strokeLinejoin="round" />
  </svg>
}

// what helps a light that loses its Wi-Fi, in the order worth trying: one tap away, so it does not crowd the page
export function SignalTips() {
  const classes = useStyles()
  const [open, setOpen] = useState(false)
  return <div data-testid="signal-tips">
    <Button size="small" color="primary" className={[classes.more, open ? classes.moreOpen : ""].join(" ")} endIcon={<ExpandMoreIcon />}
      onClick={() => setOpen(!open)} aria-expanded={open} data-testid="signal-tips-open">How to get it a better signal</Button>
    <Collapse in={open}>
      <Typography variant="body2" component="ul" className={classes.tipList}>
        <li>Aim for -67 dBm or better (three or four bars). Below about -75 dBm it starts to drop out.</li>
        <li>Lift it clear: low down, or behind a person, a camera body or a metal stand, it loses a lot.</li>
        <li>Turn it: the Wi-Fi antenna is the wavy line at one end of the board. Point that end towards the access point.</li>
        <li>Bring the Wi-Fi closer: an access point or extender near the cameras, with the same network name and password. The light picks the strongest one each time it connects.</li>
      </Typography>
      <Typography variant="caption" color="textSecondary" component="div">The reading updates every 10 seconds: move it, wait a moment, and watch the line.</Typography>
    </Collapse>
  </div>
}

const MODES: { mode: WifiMode, label: string }[] = [
  { mode: "n", label: "Normal" },
  { mode: "g", label: "Longer range" },
  { mode: "b", label: "Longest range" },
]
const modeWords = (mode: WifiMode) => `${MODES.find(m => m.mode === mode)!.label} (802.11${mode})`

type ModeResult = { mode: WifiMode, outcome: "sending" | "sent" | "saved" | "failed", problem?: string }

// A test for a light that keeps losing the Wi-Fi: join in an older, slower mode, which the ESP8266 sends with more
// power and which reaches further (tally/src/my-wifi-mode.lua). The light restarts to switch, and goes back to Normal
// by itself when it cannot join in the mode, until it restarts.
export function WifiModeTest({ health }: { health: LightHealthSummary }) {
  const classes = useStyles()
  const [result, setResult] = useState<ModeResult>()
  const name = health.light
  useEffect(() => {
    const onResult = (r: { tallyName: string, mode: WifiMode, outcome: "sent" | "saved" | "failed", problem?: string }) => {
      if (r.tallyName === name) setResult({ mode: r.mode, outcome: r.outcome, problem: r.problem })
    }
    socket.on('tally.wifimode.result', onResult)
    return () => { socket.off('tally.wifimode.result', onResult) }
  }, [name])
  const wanted = health.wifiMode?.wanted || "n"
  const inUse = health.wifiMode?.inUse || "n"
  // back after the restart, in the mode asked for: the light's own report says the rest
  useEffect(() => {
    if (result?.outcome === "saved" && wanted === result.mode) setResult(undefined)
  }, [result, wanted])
  const busy = result !== undefined && result.outcome !== "failed"
  // the one on its way, else the one asked for
  const selected = busy ? result!.mode : wanted
  // one line until wanted: the choices show once opened, or while a test is on
  const [open, setOpen] = useState(health.wifiMode !== undefined)
  const choose = (mode: WifiMode) => {
    if (busy || mode === selected) return
    setResult({ mode, outcome: "sending" })
    socket.emit('tally.wifimode', name, mode)
  }

  let tone: "ok" | "testing" | "warn" = "ok"
  let status: string | undefined
  if (result?.outcome === "sending" || result?.outcome === "sent") {
    status = `Sending ${modeWords(result.mode)} to ${name}…`
  } else if (result?.outcome === "saved") {
    status = `Saved. ${name} is restarting to join in ${modeWords(result.mode)}; it is back in a few seconds.`
  } else if (result?.outcome === "failed") {
    tone = "warn"
    status = `Not changed. ${result.problem || "The light could not save it."}`
  } else if (wanted !== "n" && inUse !== wanted) {
    tone = "warn"
    status = `It could not join the Wi-Fi in ${modeWords(wanted)}, so it went back to Normal until it restarts. The access point may not take that mode: try the other one, or set it back to Normal.`
  } else if (wanted !== "n") {
    tone = "testing"
    status = `Testing ${modeWords(wanted)}${health.uptime !== undefined ? ` for ${durationWords(health.uptime)}` : ""}. Judge it by its drop-outs over a service, not by the dBm, which hardly changes with the mode. If it is no better, set it back to Normal.`
  } else if (inUse !== "n") {
    tone = "warn"
    status = `It joins in 802.11${inUse}, though no test is set. Choose Normal to set it back.`
  }
  const shown = open || result !== undefined
  return <div className={classes.mode} data-testid="wifimode">
    <div className={classes.modeHead}>
      <Typography variant="body2" component="div" className={classes.modeNow}>
        <span>Wi-Fi mode: <b>{MODES.find(m => m.mode === selected)!.label}</b></span>
        {(selected !== "n" || shown) && <span className={classes.modeTag}>Test</span>}
      </Typography>
      {!shown && <Button size="small" variant="outlined" onClick={() => setOpen(true)} data-testid="wifimode-open">Try a longer range</Button>}
    </div>
    {shown && <>
      <Typography variant="body2" className={classes.modeIntro}>Older, slower modes may reach further, and the light needs little speed. Switching restarts it: a few seconds dark, so not while it is on air. If it cannot join in a mode, it goes back to Normal by itself.</Typography>
      <div className={classes.modeChoices} role="group" aria-label="Wi-Fi mode">
        {MODES.map(m => <ChipLikeButton key={m.mode} selected={selected === m.mode} disabled={busy && selected !== m.mode} onClick={() => choose(m.mode)}
          title={`802.11${m.mode}`} aria-pressed={selected === m.mode} data-testid={`wifimode-${m.mode}`}>{m.label}</ChipLikeButton>)}
      </div>
    </>}
    {status && <Typography variant="caption" className={[classes.modeStatus, classes[`mode${tone}`]].join(" ")} data-testid="wifimode-status" data-tone={tone}>{status}</Typography>}
  </div>
}

export const durationWords = (s?: number) => {
  if (s === undefined) return undefined
  if (s < 90) return `${s} s`
  if (s < 90 * 60) return `${Math.round(s / 60)} min`
  const h = Math.floor(s / 3600)
  return `${h} h ${Math.round((s - h * 3600) / 60)} min`
}

// what happened to one light, newest first: the latest few, the rest one tap away
const FIRST_INCIDENTS = 4
export function IncidentList({ incidents }: { incidents: Incident[] }) {
  const classes = useStyles()
  const [all, setAll] = useState(false)
  if (incidents.length === 0) return <Typography variant="body2" className={classes.none}>Nothing happened since the hub started.</Typography>
  const shown = all ? incidents : incidents.slice(0, FIRST_INCIDENTS)
  return <>
    <ul className={classes.events}>
    {shown.map((i, n) => <li key={n} className={[classes.event, i.cause === "asked" || i.cause === "hub" ? classes.eventAsked : ""].join(" ")} data-testid="health-incident" data-cause={i.cause}>
      <Typography variant="body2">{i.summary}{i.cause === "asked" || i.cause === "hub" ? " (no fault of the light)" : ""}</Typography>
      {i.advice && i.cause !== "asked" && <Typography variant="caption" component="div" className={classes.eventAdvice}>{i.advice}</Typography>}
    </li>)}
    </ul>
    {incidents.length > FIRST_INCIDENTS && <Button size="small" color="primary" className={[classes.more, all ? classes.moreOpen : ""].join(" ")} endIcon={<ExpandMoreIcon />}
      onClick={() => setAll(!all)} aria-expanded={all} data-testid="health-incidents-all">{all ? "Show fewer" : `Show all ${incidents.length}`}</Button>}
  </>
}

const calloutIcon = (health: LightHealthSummary) => {
  if (health.status === "ok") return CheckCircleIcon
  const kind = health.kind
  return kind && kind !== "asked" && kind !== "away" && kind !== "hub" ? icons[kind] : WifiOffIcon
}

// How it is and what to do, as one tinted card: green when it runs well, amber to watch, red for a problem
export function HealthCallout({ health }: { health: LightHealthSummary }) {
  const classes = useStyles()
  const Icon = calloutIcon(health)
  return <div className={[classes.callout, classes[`callout${health.status}`]].join(" ")} data-testid="health-callout">
    <span className={classes.calloutIcon}><Icon fontSize="inherit" /></span>
    <div>
      <Typography variant="body2" className={classes.headline} data-testid="health-headline">{health.headline}</Typography>
      {health.advice && <Typography variant="body2" className={classes.advice} data-testid="health-advice">{health.advice}</Typography>}
    </div>
  </div>
}

function Stat({ value, label }: { value: React.ReactNode, label: string }) {
  const classes = useStyles()
  return <div className={classes.stat}>
    <div className={classes.statValue}>{value}</div>
    <div className={classes.statLabel}>{label}</div>
  </div>
}

// One light's health, in three parts: its Wi-Fi (the signal now and over the last minutes, what helps, the mode
// test), the light itself, and what happened. The tinted card on top says how it is and what to do; on the Health
// page, where the light's row says it already, only when there is something to do (callout="trouble").
export function LightHealthDetails({ health, callout = "always" }: { health: LightHealthSummary, callout?: "always" | "trouble" }) {
  const classes = useStyles()
  const history = health.signalHistory || []
  // the tips for a light whose signal is not good, or that lost its Wi-Fi lately
  const wifiTrouble = health.signal === "fair" || health.signal === "weak" || (history.length > 0 && Math.min(...history) < -75)
    || health.incidents.some(i => i.cause === "wifi")
  const showCallout = callout === "always" || health.status !== "ok"
  const notYet = "–"
  return <div data-testid={`health-${health.light}`} data-status={health.status}>
    {showCallout && <div className={classes.section}><HealthCallout health={health} /></div>}
    <div className={classes.section}>
      <div className={classes.sectionTitle}>Wi-Fi signal</div>
      {health.rssi !== undefined
        ? <div className={classes.signalNow} data-testid="health-signal">
          <SignalBars rssi={health.rssi} size={20} />
          <span className={classes.signalDbm}>{health.rssi} dBm</span>
          <span className={classes.signalWord}>{health.signal}</span>
        </div>
        : <Typography variant="body2" className={classes.none}>Not known yet. The light says it after "Update lights".</Typography>}
      <SignalTrace history={history} />
      {wifiTrouble && <SignalTips />}
      {/* always there, as one line, for every light that reports its health (its program in the flash): 0.9.45 showed
          it only after a weak reading or a drop-out since the hub started, and it could not be found when wanted */}
      {health.heap !== undefined && <WifiModeTest health={health} />}
    </div>
    <div className={classes.section}>
      <div className={classes.sectionTitle}>The light</div>
      <div className={classes.stats}>
        <Stat value={durationWords(health.uptime) || notYet} label="Running for" />
        <Stat value={health.lastHour === 0 ? "None" : health.lastHour} label="Drop-outs, last hour" />
        <Stat value={health.heap !== undefined ? `${Math.round(health.heap / 1024)} KB` : notYet} label="Free memory" />
      </div>
    </div>
    <div className={classes.section}>
      <div className={classes.sectionTitle}>What happened</div>
      <IncidentList incidents={health.incidents} />
    </div>
  </div>
}
