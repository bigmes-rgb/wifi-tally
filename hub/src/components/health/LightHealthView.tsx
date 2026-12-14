import { makeStyles, Tooltip, Typography } from '@material-ui/core'
import BugReportIcon from '@material-ui/icons/BugReport'
import FlashOnIcon from '@material-ui/icons/FlashOn'
import MemoryIcon from '@material-ui/icons/Memory'
import SignalWifi1BarIcon from '@material-ui/icons/SignalWifi1Bar'
import SyncProblemIcon from '@material-ui/icons/SyncProblem'
import WifiOffIcon from '@material-ui/icons/WifiOff'
import React from 'react'
import type { Incident, LightHealthSummary } from '../../tally/LightHealth'
import { AMBER, GREEN, LN2, RED, TX } from '../layout/palette'

const useStyles = makeStyles(theme => ({
  badge: { display: "inline-flex", flexShrink: 0, fontSize: "1rem" },
  problem: { color: theme.palette.error.light },
  watch: { color: theme.palette.warning.main },
  ok: { color: theme.palette.success.main },
  onColour: { color: "inherit", opacity: 0.95 },
  bars: { display: "inline-block", verticalAlign: "middle" },
  status: { display: "flex", alignItems: "flex-start", gap: theme.spacing(1) },
  dot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0, marginTop: 6 },
  dotok: { background: theme.palette.success.main },
  dotwatch: { background: theme.palette.warning.main },
  dotproblem: { background: theme.palette.error.main },
  headline: { fontWeight: 600 },
  advice: { color: theme.palette.text.secondary, marginTop: theme.spacing(0.5) },
  facts: { display: "grid", gridTemplateColumns: "auto 1fr", gap: theme.spacing(0.5, 2), margin: theme.spacing(2, 0), alignItems: "start" },
  factName: { color: theme.palette.text.secondary },
  events: { listStyle: "none", margin: 0, padding: 0 },
  event: { padding: theme.spacing(0.75, 0), borderTop: "1px solid " + theme.palette.divider },
  eventAsked: { opacity: 0.6 },
  eventAdvice: { color: theme.palette.text.secondary },
  none: { color: theme.palette.text.secondary, fontStyle: "italic" },
  signalLine: { display: "inline-flex", alignItems: "center", gap: theme.spacing(0.75) },
  trace: { display: "block", width: "100%", maxWidth: 360, height: 44, marginTop: theme.spacing(0.75) },
  traceWords: { color: theme.palette.text.secondary, display: "block", marginTop: theme.spacing(0.25) },
  tips: { margin: theme.spacing(0, 0, 2), padding: theme.spacing(1.25, 1.5), borderRadius: 10, background: "rgba(255,179,71,0.08)", border: "1px solid rgba(255,179,71,0.35)" },
  tipsTitle: { fontWeight: 600, marginBottom: theme.spacing(0.5) },
  tipList: { margin: 0, paddingLeft: theme.spacing(2.25), "& li": { marginTop: theme.spacing(0.375) } },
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

// what helps a light that loses its Wi-Fi, in the order worth trying
export function SignalTips() {
  const classes = useStyles()
  return <div className={classes.tips} data-testid="signal-tips">
    <Typography variant="body2" className={classes.tipsTitle}>Finding it a better signal</Typography>
    <Typography variant="body2" component="ul" className={classes.tipList}>
      <li>Aim for -67 dBm or better (three or four bars). Below about -75 dBm it starts to drop out.</li>
      <li>Lift it clear: low down, or behind a person, a camera body or a metal stand, it loses a lot.</li>
      <li>Turn it: the Wi-Fi antenna is the wavy line at one end of the board. Point that end towards the access point.</li>
      <li>Bring the Wi-Fi closer: an access point or extender near the cameras, with the same network name and password. The light picks the strongest one each time it connects.</li>
    </Typography>
    <Typography variant="caption" color="textSecondary" component="div">The reading updates every 10 seconds: move it, wait a moment, and watch the line.</Typography>
  </div>
}

export const durationWords = (s?: number) => {
  if (s === undefined) return undefined
  if (s < 90) return `${s} s`
  if (s < 90 * 60) return `${Math.round(s / 60)} min`
  const h = Math.floor(s / 3600)
  return `${h} h ${Math.round((s - h * 3600) / 60)} min`
}

// what happened to one light, newest first
export function IncidentList({ incidents }: { incidents: Incident[] }) {
  const classes = useStyles()
  if (incidents.length === 0) return <Typography variant="body2" className={classes.none}>Nothing happened since the hub started.</Typography>
  return <ul className={classes.events}>
    {incidents.map((i, n) => <li key={n} className={[classes.event, i.cause === "asked" || i.cause === "hub" ? classes.eventAsked : ""].join(" ")} data-testid="health-incident" data-cause={i.cause}>
      <Typography variant="body2">{i.summary}{i.cause === "asked" || i.cause === "hub" ? " (no fault of the light)" : ""}</Typography>
      {i.advice && i.cause !== "asked" && <Typography variant="caption" component="div" className={classes.eventAdvice}>{i.advice}</Typography>}
    </li>)}
  </ul>
}

// One light's health: how it is, what to do, the facts behind it, and what happened.
export function LightHealthDetails({ health }: { health: LightHealthSummary }) {
  const classes = useStyles()
  const signal = health.rssi !== undefined
    ? <span className={classes.signalLine} data-testid="health-signal"><SignalBars rssi={health.rssi} /> {health.signal}, {health.rssi} dBm</span>
    : <span className={classes.none}>Not known yet. The light says it after "Update lights".</span>
  // tips when the signal is not good, or it lost the Wi-Fi lately
  const history = health.signalHistory || []
  const wifiTrouble = health.signal === "fair" || health.signal === "weak" || (history.length > 0 && Math.min(...history) < -75)
    || health.incidents.some(i => i.cause === "wifi")
  return <div data-testid={`health-${health.light}`} data-status={health.status}>
    <div className={classes.status}>
      <span className={[classes.dot, classes[`dot${health.status}`]].join(" ")} />
      <div>
        <Typography className={classes.headline} data-testid="health-headline">{health.headline}</Typography>
        {health.advice && <Typography variant="body2" className={classes.advice} data-testid="health-advice">{health.advice}</Typography>}
      </div>
    </div>
    <div className={classes.facts}>
      <Typography variant="body2" className={classes.factName}>Wi-Fi signal</Typography>
      <Typography variant="body2" component="div">{signal}<SignalTrace history={history} /></Typography>
      <Typography variant="body2" className={classes.factName}>Running for</Typography>
      <Typography variant="body2">{durationWords(health.uptime) || <span className={classes.none}>not known yet</span>}</Typography>
      <Typography variant="body2" className={classes.factName}>Free memory</Typography>
      <Typography variant="body2">{health.heap !== undefined ? `${Math.round(health.heap / 1024)} KB` : <span className={classes.none}>not known yet</span>}</Typography>
      <Typography variant="body2" className={classes.factName}>Last hour</Typography>
      <Typography variant="body2">{health.lastHour === 0 ? "No drop-outs" : health.lastHour === 1 ? "1 drop-out" : `${health.lastHour} drop-outs`}</Typography>
    </div>
    {wifiTrouble && <SignalTips />}
    <Typography variant="subtitle2" gutterBottom>What happened</Typography>
    <IncidentList incidents={health.incidents} />
  </div>
}
