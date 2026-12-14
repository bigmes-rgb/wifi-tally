import { Button, Collapse, makeStyles, Paper, Typography } from '@material-ui/core'
import CheckCircleIcon from '@material-ui/icons/CheckCircle'
import ErrorIcon from '@material-ui/icons/Error'
import ExpandMoreIcon from '@material-ui/icons/ExpandMore'
import ReportProblemIcon from '@material-ui/icons/ReportProblem'
import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { durationWords, LightHealthDetails, MiniTrace, SignalBars } from '../components/health/LightHealthView'
import Layout, { PageHeader } from '../components/layout/Layout'
import { DM, levelFill, levelLine, levelText, LN, S3 } from '../components/layout/palette'
import { Tally, UdpTally } from '../domain/Tally'
import useChannels from '../hooks/useChannels'
import useLightHealth from '../hooks/useLightHealth'
import useTallies from '../hooks/useTallies'
import { socket } from '../hooks/useSocket'
import { channelLabel } from '../lib/preService'
import { orderTallies } from '../lib/tallyOrder'
import type { HealthStatus, LightHealthSummary } from '../tally/LightHealth'

const level = (status: HealthStatus) => status === "problem" ? 3 : status === "watch" ? 2 : 1
const worst = (a: HealthStatus, b: HealthStatus) => level(a) >= level(b) ? a : b

// one row: dot, light, how it is, Wi-Fi, drop-outs, running for, the arrow. A narrow window keeps the light (with how
// it is under its name), its Wi-Fi and the arrow.
const columns = "12px minmax(120px, 1.1fr) minmax(140px, 1.6fr) minmax(150px, 1fr) 100px 100px 24px"
const narrowColumns = "12px minmax(0, 1fr) auto 24px"

const useStyles = makeStyles(theme => ({
  // the answer to "is everything all right?", first
  summary: { display: "flex", alignItems: "center", gap: theme.spacing(2), padding: theme.spacing(2, 2.5), marginBottom: theme.spacing(2.5), borderRadius: 12, border: "1px solid" },
  summary1: { background: levelFill(1), borderColor: levelLine(1), "& $summaryIcon": { color: levelText(1) } },
  summary2: { background: levelFill(2), borderColor: levelLine(2), "& $summaryIcon": { color: levelText(2) } },
  summary3: { background: levelFill(3), borderColor: levelLine(3), "& $summaryIcon": { color: levelText(3) } },
  summary0: { background: theme.palette.background.paper, borderColor: LN },
  summaryIcon: { fontSize: 34, flexShrink: 0, display: "flex", color: DM },
  summaryTitle: { fontSize: "1.15rem", fontWeight: 700, lineHeight: 1.3 },
  summaryLine: { color: theme.palette.text.secondary, marginTop: 2 },
  list: { borderRadius: 12, overflow: "hidden" },
  listHead: {
    display: "grid", gridTemplateColumns: columns, gap: theme.spacing(2), alignItems: "center", padding: theme.spacing(1.25, 2),
    borderBottom: "1px solid " + LN, fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: DM,
    [theme.breakpoints.down("sm")]: { display: "none" },
  },
  row: { borderTop: "1px solid " + LN, "&:first-of-type": { borderTop: 0 } },
  rowOpen: { background: "rgba(255,255,255,0.015)" },
  rowButton: {
    display: "grid", gridTemplateColumns: columns, gap: theme.spacing(2), alignItems: "center", width: "100%", padding: theme.spacing(1.5, 2),
    background: "none", border: 0, color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer",
    "&:hover": { background: S3 + "66" },
    "&:focus-visible": { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: -2 },
    [theme.breakpoints.down("sm")]: { gridTemplateColumns: narrowColumns, gap: theme.spacing(1.5) },
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dot1: { background: levelText(1) },
  dot2: { background: levelText(2) },
  dot3: { background: levelText(3) },
  dotOff: { background: "transparent", border: `2px solid ${DM}` },
  light: { minWidth: 0 },
  name: { fontWeight: 700, display: "flex", alignItems: "center", gap: theme.spacing(1), minWidth: 0 },
  nameText: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", [theme.breakpoints.down("sm")]: { whiteSpace: "normal", overflowWrap: "anywhere" } },
  input: { color: DM, fontSize: "0.85rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  away: { fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: DM, border: `1px solid ${LN}`, borderRadius: 4, padding: "0 5px", flexShrink: 0 },
  how: { fontSize: "0.92rem", minWidth: 0 },
  how1: { color: theme.palette.text.secondary },
  how2: { color: levelText(2) },
  how3: { color: levelText(3) },
  howWide: { [theme.breakpoints.down("sm")]: { display: "none" } },
  howNarrow: { display: "none", fontSize: "0.85rem", marginTop: 2, [theme.breakpoints.down("sm")]: { display: "block" } },
  wifi: { display: "flex", alignItems: "center", gap: theme.spacing(1), whiteSpace: "nowrap", fontSize: "0.92rem" },
  spark: { [theme.breakpoints.down("xs")]: { display: "none" } },
  quiet: { color: DM },
  number: { fontSize: "0.92rem", [theme.breakpoints.down("sm")]: { display: "none" } },
  arrow: { color: DM, transition: "transform 150ms", display: "flex" },
  arrowOpen: { transform: "rotate(180deg)" },
  panel: { padding: theme.spacing(0.5, 2, 2.5, 6), maxWidth: 760, [theme.breakpoints.down("sm")]: { paddingLeft: theme.spacing(2) } },
  panelActions: { display: "flex", justifyContent: "flex-end", marginTop: theme.spacing(2) },
  empty: { padding: theme.spacing(3, 2), color: DM },
  note: { display: "block", color: DM, margin: theme.spacing(2.5, 0.5, 0), maxWidth: 760 },
}))

// Every light's health on one page: first whether they are all right, then one row each with how it is, its Wi-Fi and
// its drop-outs. A row opens to the rest: its signal over the last minutes, what helps, the light itself, and what
// happened. Since the hub started; the hub's log keeps the same lines for later.
function HealthPage() {
  const classes = useStyles()
  const health = useLightHealth()
  const channels = useChannels() || []
  const lights = orderTallies((useTallies() || []).filter(t => t instanceof UdpTally), channels)
  const statusOf = (t: Tally): HealthStatus => health?.get(t.name)?.status || "ok"
  const needLook = lights.filter(t => statusOf(t) !== "ok")
  const clearable = lights.filter(t => (health?.get(t.name)?.lastHour || 0) > 0)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (name: string) => setOpen(o => { const n = new Set(o); n.has(name) ? n.delete(name) : n.add(name); return n })
  // from a light's card, or the summary: that light, opened
  const { hash } = useLocation()
  const ready = lights.length > 0
  useEffect(() => {
    if (!hash || !ready) return
    const id = decodeURIComponent(hash.slice(1))
    const name = id.replace(/^light-/, "")
    setOpen(o => new Set(o).add(name))
    setTimeout(() => document.getElementById(id)?.scrollIntoView?.({ behavior: "smooth", block: "start" }), 50)
  }, [hash, ready])
  const show = (name: string) => {
    setOpen(o => new Set(o).add(name))
    setTimeout(() => document.getElementById(`light-${name}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" }), 50)
  }

  const overall = needLook.reduce<HealthStatus>((w, t) => worst(w, statusOf(t)), "ok")
  const summaryLevel = lights.length === 0 ? 0 : level(overall)
  const SummaryIcon = summaryLevel === 3 ? ErrorIcon : summaryLevel === 2 ? ReportProblemIcon : CheckCircleIcon
  const title = lights.length === 0 ? "No lights yet"
    : needLook.length === 0 ? (lights.length === 1 ? "The light is running well" : `All ${lights.length} lights are running well`)
      : needLook.length === 1 ? `${needLook[0].name} needs a look` : `${needLook.length} lights need a look`

  return <Layout testId="health">
    <PageHeader title="Health" detail="How each light has been doing since the hub started."
      actions={clearable.length > 0 && <Button variant="outlined" size="small" onClick={() => socket.emit('health.clear')} data-testid="health-clear-all"
        title="The lights are fine now: stop warning about what already happened. It stays listed under each light.">
        Clear all warnings
      </Button>} />

    <div className={[classes.summary, classes[`summary${summaryLevel}`]].join(" ")} data-testid="health-summary" data-status={lights.length === 0 ? "none" : overall}>
      <span className={classes.summaryIcon}><SummaryIcon fontSize="inherit" /></span>
      <div>
        <div className={classes.summaryTitle}>{title}</div>
        {lights.length === 0
          ? <Typography variant="body2" className={classes.summaryLine}>A light shows here once it is switched on and finds the hub.</Typography>
          : needLook.length === 0
            ? <Typography variant="body2" className={classes.summaryLine}>Nothing to do. Open a light to see its Wi-Fi signal and what happened.</Typography>
            : needLook.map(t => <Typography key={t.name} variant="body2" className={classes.summaryLine}>
              {needLook.length > 1 && <b>{t.name}: </b>}{health?.get(t.name)?.headline}.{" "}
              <Button size="small" color="primary" onClick={() => show(t.name)} data-testid={`health-show-${t.name}`} style={{ padding: "0 4px", minWidth: 0, verticalAlign: "baseline" }}>What to do</Button>
            </Typography>)}
      </div>
    </div>

    {lights.length > 0 && <Paper className={classes.list}>
      <div className={classes.listHead} aria-hidden>
        <span /><span>Light</span><span>How it is</span><span>Wi-Fi</span><span title="In the last hour">Drop-outs</span><span>Running for</span><span />
      </div>
      {lights.map(t => <LightRow key={t.name} tally={t} health={health?.get(t.name)} channelText={t.isPatched() ? channelLabel(t.channelId, channels) : "No input"}
        open={open.has(t.name)} onToggle={() => toggle(t.name)} />)}
    </Paper>}

    <Typography variant="caption" className={classes.note}>
      Why a light went away is worked out from what it tells the hub when it comes back. The lights cannot measure their
      supply voltage: a restart "as if switched on" that nobody asked for is what a power dip looks like, the more so the
      moment it goes on air and its LEDs draw the most current.
    </Typography>
  </Layout>
}

function LightRow({ tally, health: h, channelText, open, onToggle }: { tally: Tally, health?: LightHealthSummary, channelText: string, open: boolean, onToggle: () => void }) {
  const classes = useStyles()
  const online = tally.isConnected()
  const lvl = level(h?.status || "ok")
  const how = h ? h.headline : "Nothing heard yet"
  const history = h?.signalHistory || []
  return <div className={[classes.row, open ? classes.rowOpen : ""].join(" ")} id={`light-${tally.name}`} data-testid={`healthrow-${tally.name}`} data-status={h?.status || "ok"}>
    <button type="button" className={classes.rowButton} onClick={onToggle} aria-expanded={open} data-testid={`healthrow-${tally.name}-open`}>
      <span className={[classes.dot, online ? classes[`dot${lvl}`] : classes.dotOff].join(" ")} />
      <span className={classes.light}>
        <span className={classes.name}><span className={classes.nameText}>{tally.name}</span>{!online && <span className={classes.away}>{tally.isMissing() ? "missing" : "offline"}</span>}</span>
        <span className={classes.input} style={{ display: "block" }}>{channelText}</span>
        <span className={[classes.howNarrow, classes[`how${lvl}`]].join(" ")}>{how}</span>
      </span>
      <span className={[classes.how, classes.howWide, classes[`how${lvl}`]].join(" ")}>{how}</span>
      <span className={classes.wifi}>
        {h?.rssi !== undefined && online
          ? <><SignalBars rssi={h.rssi} size={16} /><span>{h.rssi} dBm</span><MiniTrace history={history} className={classes.spark} /></>
          : <span className={classes.quiet}>–</span>}
      </span>
      <span className={classes.number} title="In the last hour">{h ? (h.lastHour === 0 ? <span className={classes.quiet}>None</span> : h.lastHour) : <span className={classes.quiet}>–</span>}</span>
      <span className={classes.number}>{h?.uptime !== undefined && online ? durationWords(h.uptime) : <span className={classes.quiet}>–</span>}</span>
      <span className={[classes.arrow, open ? classes.arrowOpen : ""].join(" ")}><ExpandMoreIcon /></span>
    </button>
    <Collapse in={open} unmountOnExit>
      <div className={classes.panel}>
        {h ? <LightHealthDetails health={h} callout="trouble" /> : <Typography variant="body2" color="textSecondary">Nothing heard from this light since the hub started.</Typography>}
        {(h?.lastHour || 0) > 0 && <div className={classes.panelActions}>
          <Button size="small" variant="outlined" onClick={() => socket.emit('health.clear', tally.name)} data-testid={`health-clear-${tally.name}`}
            title="It is fine now: stop warning about what already happened. It stays listed above.">Clear warning</Button>
        </div>}
      </div>
    </Collapse>
  </div>
}

export default HealthPage
