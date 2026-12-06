import { makeStyles, Tooltip, Typography } from '@material-ui/core'
import BugReportIcon from '@material-ui/icons/BugReport'
import FlashOnIcon from '@material-ui/icons/FlashOn'
import MemoryIcon from '@material-ui/icons/Memory'
import SignalWifi1BarIcon from '@material-ui/icons/SignalWifi1Bar'
import SyncProblemIcon from '@material-ui/icons/SyncProblem'
import WifiOffIcon from '@material-ui/icons/WifiOff'
import React from 'react'
import type { Incident, LightHealthSummary } from '../../tally/LightHealth'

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
  facts: { display: "grid", gridTemplateColumns: "auto 1fr", gap: theme.spacing(0.5, 2), margin: theme.spacing(2, 0), alignItems: "center" },
  factName: { color: theme.palette.text.secondary },
  events: { listStyle: "none", margin: 0, padding: 0 },
  event: { padding: theme.spacing(0.75, 0), borderTop: "1px solid " + theme.palette.divider },
  eventAsked: { opacity: 0.6 },
  eventAdvice: { color: theme.palette.text.secondary },
  none: { color: theme.palette.text.secondary, fontStyle: "italic" },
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

// four bars, lit by the signal; grey when the light has not said (it needs "Update lights")
export function SignalBars({ rssi, size = 16 }: { rssi?: number, size?: number }) {
  const classes = useStyles()
  const lit = rssi === undefined ? 0 : rssi >= -60 ? 4 : rssi >= -67 ? 3 : rssi >= -75 ? 2 : 1
  const colour = lit >= 3 ? "#00bc8c" : lit === 2 ? "#f39c12" : lit === 1 ? "#e74c3c" : "#666"
  return <svg width={size} height={size} viewBox="0 0 16 16" className={classes.bars} aria-hidden>
    {[0, 1, 2, 3].map(n => <rect key={n} x={1 + n * 4} y={12 - n * 3.5} width={3} height={4 + n * 3.5} rx={0.6} fill={n < lit ? colour : "#555"} />)}
  </svg>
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
    ? <span><SignalBars rssi={health.rssi} /> {health.signal}, {health.rssi} dBm</span>
    : <span className={classes.none}>Not known yet. The light says it after "Update lights".</span>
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
      <Typography variant="body2" component="div">{signal}</Typography>
      <Typography variant="body2" className={classes.factName}>Running for</Typography>
      <Typography variant="body2">{durationWords(health.uptime) || <span className={classes.none}>not known yet</span>}</Typography>
      <Typography variant="body2" className={classes.factName}>Free memory</Typography>
      <Typography variant="body2">{health.heap !== undefined ? `${Math.round(health.heap / 1024)} KB` : <span className={classes.none}>not known yet</span>}</Typography>
      <Typography variant="body2" className={classes.factName}>Last hour</Typography>
      <Typography variant="body2">{health.lastHour === 0 ? "No drop-outs" : health.lastHour === 1 ? "1 drop-out" : `${health.lastHour} drop-outs`}</Typography>
    </div>
    <Typography variant="subtitle2" gutterBottom>What happened</Typography>
    <IncidentList incidents={health.incidents} />
  </div>
}
