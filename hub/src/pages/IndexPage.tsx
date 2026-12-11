import React, { useState } from 'react'
import useSocketInfo from '../hooks/useSocketInfo'
import useMixerInfo, { useMixerProblem } from '../hooks/useMixerInfo'
import Layout, { PageHeader } from '../components/layout/Layout'
import Tally from '../domain/Tally'
import useTallies from '../hooks/useTallies'
import TallyComponent from '../components/Tally'
import { Button, makeStyles, Typography } from '@material-ui/core'
import CheckIcon from '@material-ui/icons/Check'
import { Alert, AlertTitle } from '@material-ui/lab'
import TallyCreate from '../components/TallyCreate'
import AddPhoneButton from '../components/AddPhone'
import { Link as RouterLink, Redirect } from 'react-router-dom'
import AddIcon from '@material-ui/icons/Add'
import { useLightsOff, useSetupConfiguration } from '../hooks/useConfiguration'
import useOtherHubs from '../hooks/useOtherHubs'
import useChannels from '../hooks/useChannels'
import UpdateLights from '../components/UpdateLights'
import { socket } from '../hooks/useSocket'
import Channel from '../domain/Channel'
import { orderTallies } from '../lib/tallyOrder'


const useStyles = makeStyles(theme => {
  return {
    filters: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: theme.spacing(1),
      marginBottom: theme.spacing(2),
    },
    filter: {
      borderRadius: 16,
      padding: theme.spacing(0.25, 1.5),
      fontWeight: 500,
      color: theme.palette.text.secondary,
      borderColor: theme.palette.divider,
    },
    filterOn: {
      color: theme.palette.text.primary,
      borderColor: theme.palette.primary.main,
      background: "rgba(91,141,239,0.12)",
      "&:hover": { background: "rgba(91,141,239,0.18)" },
    },
    alert: {
      marginBottom: theme.spacing(2)
    },
    // the lights, as cards, as many in a row as the window has room for
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(236px, 1fr))",
      gap: theme.spacing(1.5),
      alignItems: "stretch",
    },
  }
})

// in the order of the switcher's inputs (see lib/tallyOrder), so the page reads like the switcher
const createTallyList = (tallies: Tally[]|null, channels: Channel[], showDisconnected: boolean, showUnpatched: boolean) => {
  if(!tallies) { return null }
  return orderTallies(tallies.filter(
    tally => (tally.isActive() || showDisconnected) && (tally.isPatched() || showUnpatched)
  ), channels)
}

const IndexPage = () => {
  const rawTallies = useTallies()
  const [showDisconnected, setShowDisconnected] = useState(true)
  const [showUnpatched, setShowUnpatched] = useState(true)
  const isMixerConnected = useMixerInfo()
  const mixerProblem = useMixerProblem()
  const isHubConnected = useSocketInfo()
  const setupState = useSetupConfiguration()
  const otherHubs = useOtherHubs()
  const lightsOff = useLightsOff()
  const channels = useChannels()
  const classes = useStyles()

  // a hub that has never been configured starts with the wizard
  if (setupState?.needed) {
    return <Redirect to="/setup" />
  }

  const tallies = createTallyList(rawTallies, channels || [], showDisconnected, showUnpatched)

  const toggleDisconnected = e => {
    setShowDisconnected(!showDisconnected)
  }

  const toggleUnpatched = e => {
    setShowUnpatched(!showUnpatched)
  }


  const total = rawTallies ? rawTallies.length : 0
  const hidden = total - (tallies ? tallies.length : 0)

  return (
    <Layout testId="index">
      <PageHeader title="Lights"
        detail={rawTallies === null ? "Waiting for the hub…" : total === 0 ? "No lights yet. Build one, or add a phone." : <>
          <span data-testid="lights-count">{rawTallies.filter(t => t.isActive()).length} of {total} on</span>
          {hidden > 0 ? ` · ${hidden} hidden` : ""} · in the order of the switcher's inputs
        </>}
        actions={<>
          <AddPhoneButton variant="outlined" />
          <Button variant="contained" color="primary" component={RouterLink} to="/setup/light" startIcon={<AddIcon />} data-testid="add-light">Build a light</Button>
        </>} />
      <div className={classes.filters}>
        <Button size="small" variant="outlined" className={[classes.filter, showDisconnected ? classes.filterOn : ""].join(" ")} aria-pressed={showDisconnected}
          startIcon={showDisconnected ? <CheckIcon /> : undefined} onClick={toggleDisconnected} data-testid="toggle-disconnected">Offline lights</Button>
        <Button size="small" variant="outlined" className={[classes.filter, showUnpatched ? classes.filterOn : ""].join(" ")} aria-pressed={showUnpatched}
          startIcon={showUnpatched ? <CheckIcon /> : undefined} onClick={toggleUnpatched} data-testid="toggle-unpatched">Lights with no input</Button>
      </div>
      { isHubConnected && otherHubs.length > 0 && (
        <Alert severity="error" className={classes.alert} data-testid="other-hubs">
          <AlertTitle>Another ACC Tally is running on {otherHubs.map(h => `${h.hostname} (${h.address})`).join(" and ")}</AlertTitle>
          Each light follows the first hub that answers it and talks to that one only. With two hubs running, every
          light shows up on one of them and goes missing on the other, for no reason it can give. Close ACC Tally on
          the other computer and leave only this one running.
        </Alert>
      )}
      { isHubConnected && lightsOff && (
        <Alert severity="error" className={classes.alert} data-testid="lights-off-banner"
          action={<Button color="inherit" size="small" onClick={() => socket.emit('config.change.lightsOff', false)} data-testid="lights-off-turn-on">Turn on</Button>}>
          <AlertTitle>All lights are switched off</AlertTitle>
          They stay dark, for when the room is used without ACC Tally. Turn them on before the service.
        </Alert>
      )}
      { isHubConnected && <UpdateLights /> }
      { isHubConnected && !isMixerConnected && mixerProblem && (
        <Alert severity="warning" className={classes.alert} data-testid="mixer-problem">
          <AlertTitle>Switcher not connected</AlertTitle>
          {mixerProblem} The hub keeps trying on its own.
        </Alert>
      )}
      { isHubConnected ? "" : (
        <Alert severity="error" className={classes.alert}>
          <AlertTitle>Hub disconnected</AlertTitle>
          <Typography paragraph>The displayed information might be outdated.</Typography>
          <Typography>We will try to reconnect automatically, but you might also try to reload the page.</Typography>
        </Alert>
      )}
      <div className={classes.grid} data-testid="lights-grid">
        {tallies ? tallies.map(tally => <TallyComponent tally={tally} key={`${tally.type}-${tally.name}`} />) : ""}
        <TallyCreate />
      </div>
    </Layout>
  )
}

export default IndexPage;