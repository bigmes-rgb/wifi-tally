import React, { useEffect, useRef, useState } from 'react'
import { Button, makeStyles, Paper } from '@material-ui/core'
import FileCopyOutlinedIcon from '@material-ui/icons/FileCopyOutlined'
import CheckIcon from '@material-ui/icons/Check'
import Layout, { PageHeader } from '../components/layout/Layout'
import useHubInfo from '../hooks/useHubInfo'
import { BG, BLUE, DM, GREEN, LN, LN2, RED, S1, S2, S3, TX } from '../components/layout/palette'

const useStyles = makeStyles(theme => ({
  // side by side only when each card has room for its address on one line
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: theme.spacing(1.5), marginBottom: theme.spacing(1.5) },
  card: { padding: theme.spacing(2.25, 2.5), display: "flex", flexDirection: "column", gap: theme.spacing(1.25) },
  kind: { fontSize: "0.64rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: BLUE },
  title: { margin: 0, fontSize: "1.15rem", fontWeight: 700 },
  text: { margin: 0, color: DM, fontSize: "0.9rem", lineHeight: 1.5 },
  // a dock's name and address, each to copy into OBS
  field: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: theme.spacing(0.5, 1), alignItems: "center" },
  fieldLabel: { gridColumn: "1 / -1", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: DM },
  value: {
    flexGrow: 1, minWidth: 0,
    padding: "7px 10px", borderRadius: 8, background: BG, border: "1px solid " + LN,
    fontFamily: '"Cascadia Mono", "Consolas", "SFMono-Regular", monospace', fontSize: "0.82rem",
    overflowWrap: "anywhere", userSelect: "all",
  },
  copy: { flexShrink: 0, minWidth: 86 },
  copied: { color: GREEN, borderColor: GREEN },
  steps: { padding: theme.spacing(2.25, 2.5), display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: theme.spacing(2, 4), alignItems: "center", [theme.breakpoints.down("sm")]: { gridTemplateColumns: "minmax(0, 1fr)" } },
  list: { margin: 0, padding: 0, listStyle: "none", counterReset: "step", display: "flex", flexDirection: "column", gap: theme.spacing(1.5) },
  step: {
    position: "relative", paddingLeft: 38, fontSize: "0.92rem", lineHeight: 1.5,
    "&::before": {
      counterIncrement: "step", content: "counter(step)",
      position: "absolute", left: 0, top: -1, width: 26, height: 26, borderRadius: 13,
      display: "flex", alignItems: "center", justifyContent: "center",
      background: S3, border: "1px solid " + LN2, fontSize: "0.78rem", fontWeight: 700,
    },
  },
  key: { padding: "1px 6px", borderRadius: 5, background: S2, border: "1px solid " + LN2, fontSize: "0.82rem", whiteSpace: "nowrap" },
  note: { marginTop: theme.spacing(1.5), color: DM, fontSize: "0.85rem", lineHeight: 1.5 },
  picture: { width: 300, maxWidth: "100%", height: "auto", display: "block" },
}))

// the text onto the clipboard: the browser's way, else the old way (a page on another computer's address is not
// "secure" to the browser, and OBS's browser may refuse the new way)
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) { await navigator.clipboard.writeText(text); return true }
  } catch (e) { /* the old way, below */ }
  const area = document.createElement("textarea")
  area.value = text
  area.style.position = "fixed"
  area.style.opacity = "0"
  document.body.appendChild(area)
  area.select()
  let done = false
  try { done = document.execCommand("copy") } catch (e) { done = false }
  area.remove()
  return done
}

function Field({ label, value, testId }: { label: string, value: string, testId: string }) {
  const classes = useStyles()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const copy = async () => {
    if (!await copyText(value)) return
    setCopied(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
  }
  return <div className={classes.field}>
    <span className={classes.fieldLabel}>{label}</span>
    <span className={classes.value} data-testid={testId}>{value}</span>
    <Button size="small" variant="outlined" className={[classes.copy, copied ? classes.copied : ""].join(" ")}
      startIcon={copied ? <CheckIcon /> : <FileCopyOutlinedIcon />} onClick={copy} data-testid={`${testId}-copy`}>
      {copied ? "Copied" : "Copy"}
    </Button>
  </div>
}

// OBS, drawn small: the program, the docks along the bottom (ours in blue) and the hub floating as its own window
function ObsPicture({ className }: { className: string }) {
  return <svg viewBox="0 0 300 190" className={className} role="img" aria-label="OBS with the ACC Tally dock next to Scenes and Sources, and the ACC Tally Hub as a window of its own">
    <rect x="1" y="1" width="250" height="160" rx="8" fill={S1} stroke={LN2} />
    <rect x="10" y="12" width="232" height="86" rx="4" fill={BG} stroke={LN} />
    <rect x="96" y="40" width="60" height="30" rx="3" fill="none" stroke={RED} strokeWidth="2" />
    <text x="126" y="59" fill={DM} fontSize="9" textAnchor="middle" fontFamily="sans-serif">Program</text>
    {[["Scenes", 10], ["Sources", 63]].map(([name, x]) => <g key={name as string}>
      <rect x={x as number} y="106" width="48" height="46" rx="4" fill={S2} stroke={LN} />
      <text x={(x as number) + 24} y="119" fill={DM} fontSize="8" textAnchor="middle" fontFamily="sans-serif">{name}</text>
    </g>)}
    <rect x="116" y="106" width="88" height="46" rx="4" fill="#1b2740" stroke={BLUE} strokeWidth="1.5" />
    <text x="160" y="119" fill={TX} fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="sans-serif">ACC Tally</text>
    <rect x="122" y="125" width="37" height="9" rx="2" fill={RED} opacity="0.85" />
    <rect x="161" y="125" width="37" height="9" rx="2" fill={GREEN} opacity="0.85" />
    <rect x="122" y="138" width="76" height="8" rx="2" fill={S3} />
    <rect x="212" y="66" width="86" height="120" rx="7" fill={S1} stroke={BLUE} strokeWidth="1.5" />
    <rect x="213" y="67" width="84" height="15" rx="6" fill="#12151b" />
    <text x="255" y="78" fill={TX} fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="sans-serif">ACC Tally Hub</text>
    <rect x="218" y="88" width="14" height="92" rx="3" fill="#12151b" />
    {[0, 1, 2, 3].map(i => <rect key={i} x="236" y={88 + i * 23.5} width="56" height="19" rx="3" fill={S2} stroke={LN} />)}
  </svg>
}

// How to run ACC Tally from inside OBS: the dock, and the whole hub, both as OBS custom browser docks
function ObsPage() {
  const classes = useStyles()
  const hub = useHubInfo()
  const origin = window.location.origin
  const onThisComputer = /^https?:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(origin)
  const elsewhere = hub?.addresses?.[0] ? `${window.location.protocol}//${hub.addresses[0]}${window.location.port ? ":" + window.location.port : ""}` : null

  return <Layout testId="obs">
    <PageHeader title="Use in OBS"
      detail="Run the service from inside OBS, next to the X70 head: the dock for what is on air, and the whole hub in a window of its own. OBS keeps both where you put them." />
    <div className={classes.grid}>
      <Paper className={classes.card} data-testid="obs-dock">
        <span className={classes.kind}>For the service</span>
        <h2 className={classes.title}>The dock</h2>
        <p className={classes.text}>On air, next, and every light at a glance. Click a light to flash it; its ⋮ renames it, sets it up, or shows why it went away.</p>
        <Field label="Name" value="ACC Tally" testId="obs-dock-name" />
        <Field label="URL" value={`${origin}/dock`} testId="obs-dock-url" />
      </Paper>
      <Paper className={classes.card} data-testid="obs-hub">
        <span className={classes.kind}>For everything else</span>
        <h2 className={classes.title}>The hub</h2>
        <p className={classes.text}>Every page of this window: the lights, their health, the switcher, building and updating lights. Float it for a window of its own, as the X70 Head window has. Or skip it: the ⚙ at the top of the dock opens the hub in a window whenever you need it.</p>
        <Field label="Name" value="ACC Tally Hub" testId="obs-hub-name" />
        <Field label="URL" value={`${origin}/`} testId="obs-hub-url" />
      </Paper>
    </div>
    <Paper className={classes.steps}>
      <div>
        <ol className={classes.list}>
          <li className={classes.step}>In OBS, open the <span className={classes.key}>Docks</span> menu and choose <span className={classes.key}>Custom Browser Docks…</span></li>
          <li className={classes.step}>In the first empty row, type the dock's name and paste its URL. Do the same for the hub in the next row.</li>
          <li className={classes.step}>Press <span className={classes.key}>Apply</span>. Drag the dock next to Scenes and Sources. Float the hub with the button at its top right, or put it behind the dock as a tab.</li>
        </ol>
        <div className={classes.note} data-testid="obs-elsewhere">
          {onThisComputer
            ? <>These addresses work in OBS on this computer.{elsewhere && <> For OBS on another computer, use <strong>{elsewhere}</strong> in their place.</>}</>
            : <>These addresses work from any computer on this network. For OBS on the hub's own computer, <strong>http://localhost{window.location.port ? ":" + window.location.port : ""}</strong> works too.</>}
          {" "}Already have the dock? Its ⚙ opens the hub; adding the hub as a dock as well is up to you.
        </div>
      </div>
      <ObsPicture className={classes.picture} />
    </Paper>
  </Layout>
}

export default ObsPage
