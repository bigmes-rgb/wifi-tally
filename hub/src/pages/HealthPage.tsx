import { Button, makeStyles, Paper, Typography } from '@material-ui/core'
import { Alert } from '@material-ui/lab'
import React, { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { LightHealthDetails } from '../components/health/LightHealthView'
import Layout, { PageHeader } from '../components/layout/Layout'
import { UdpTally } from '../domain/Tally'
import useChannels from '../hooks/useChannels'
import useLightHealth from '../hooks/useLightHealth'
import useTallies from '../hooks/useTallies'
import { socket } from '../hooks/useSocket'
import { channelLabel } from '../lib/preService'
import { orderTallies } from '../lib/tallyOrder'

const useStyles = makeStyles(theme => ({
  clear: { marginLeft: theme.spacing(1), padding: theme.spacing(0, 1), minWidth: 0 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: theme.spacing(1.5), alignItems: "start" },
  card: { padding: theme.spacing(2, 2.25) },
  cardHead: { display: "flex", alignItems: "baseline", gap: theme.spacing(1), marginBottom: theme.spacing(1.5) },
  name: { fontSize: "1.05rem", fontWeight: 700 },
  input: { color: theme.palette.text.secondary, flexGrow: 1 },
  state: { fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" },
  online: { color: theme.palette.success.main },
  away: { color: theme.palette.warning.main },
  note: { marginTop: theme.spacing(3) },
}))

// Every light's health on one page: whether it runs well, why it went away when it did, its Wi-Fi signal and
// memory, and what to do about it. Since the hub started; the hub's log keeps the same lines for later.
function HealthPage() {
  const classes = useStyles()
  const health = useLightHealth()
  const channels = useChannels() || []
  const lights = orderTallies((useTallies() || []).filter(t => t instanceof UdpTally), channels)
  const needLook = lights.filter(t => (health?.get(t.name)?.status || "ok") !== "ok")
  const clearable = lights.filter(t => (health?.get(t.name)?.lastHour || 0) > 0)
  // from a light's card: straight to that light
  const { hash } = useLocation()
  const ready = lights.length > 0
  useEffect(() => {
    if (!hash || !ready) return
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView?.({ behavior: "smooth", block: "start" })
  }, [hash, ready])

  return <Layout testId="health">
    <PageHeader title="Health" detailTestId="health-summary"
      detail={<>
        {lights.length === 0 ? "No lights yet."
          : needLook.length === 0 ? "All lights running well."
            : `${needLook.length === 1 ? `${needLook[0].name} needs` : `${needLook.length} lights need`} a look.`}
        {" "}Why a light went away is worked out from what it tells the hub when it comes back.
      </>}
      actions={clearable.length > 0 && <Button variant="outlined" size="small" onClick={() => socket.emit('health.clear')} data-testid="health-clear-all"
        title="The lights are fine now: stop warning about what already happened. It stays listed below.">
        Clear all warnings
      </Button>} />
    <div className={classes.grid}>
      {lights.map(t => {
        const h = health?.get(t.name)
        return <Paper key={t.name} className={classes.card} id={`light-${t.name}`}>
          <div className={classes.cardHead}>
            <span className={classes.name}>{t.name}</span>
            <span className={classes.input}>{t.isPatched() ? channelLabel(t.channelId, channels) : "No input"}</span>
            <span className={[classes.state, t.isConnected() ? classes.online : classes.away].join(" ")}>{t.isConnected() ? "online" : t.isMissing() ? "missing" : "offline"}</span>
            {(h?.lastHour || 0) > 0 && <Button size="small" className={classes.clear} onClick={() => socket.emit('health.clear', t.name)} data-testid={`health-clear-${t.name}`}>Clear</Button>}
          </div>
          {h ? <LightHealthDetails health={h} /> : <Typography variant="body2" color="textSecondary">Nothing heard from this light since the hub started.</Typography>}
        </Paper>
      })}
    </div>
    <Alert severity="info" className={classes.note}>
      The lights cannot measure their supply voltage. What they can say is why they restarted: a restart "as if switched
      on" that nobody asked for is what a power dip looks like, the more so when it happens the moment the light goes
      on air and its LEDs draw the most current. The Wi-Fi signal and memory show after "Update lights".
    </Alert>
  </Layout>
}

export default HealthPage
