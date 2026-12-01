import React, { useState } from 'react'
import useSocketInfo from '../hooks/useSocketInfo'
import useMixerInfo, { useMixerProblem } from '../hooks/useMixerInfo'
import Layout from '../components/layout/Layout'
import Tally from '../domain/Tally'
import useTallies from '../hooks/useTallies'
import TallyComponent from '../components/Tally'
import { Box, Button, ButtonGroup, makeStyles, Tooltip, Typography } from '@material-ui/core'
import DesktopWindowsIcon from '@material-ui/icons/DesktopWindows'
import WifiIcon from '@material-ui/icons/Wifi'
import ServerIcon from '@material-ui/icons/Dns';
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
import PreServiceCheck from '../components/PreServiceCheck'
import Dimmer from '../components/Dimmer'
import Channel from '../domain/Channel'
import { orderTallies } from '../lib/tallyOrder'


const useStyles = makeStyles(theme => {
  return {
    buttons: {
      display: "flex",
      flexWrap: "wrap",
      gap: theme.spacing(1),
      marginBottom: theme.spacing(2),
    },
    tools: {
      marginLeft: "auto",
    },
    button: {
      textTransform: "none",
    },
    buttonIcon: {
      marginRight: theme.spacing(1)
    },
    alert: {
      marginBottom: theme.spacing(2)
    },
  }
})

const countConnectedTallies = tallies => {
  if(!tallies) { return null }
  return tallies.reduce((count, tally) => count + (Tally.fromJson(tally).isConnected() ? 1 : 0), 0)
}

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

  const nrConnectedTallies = countConnectedTallies(tallies)

  return (
    <Layout testId="index">
      <div className={classes.buttons}>
        <ButtonGroup size="small" variant="contained">
          <Button data-testid="toggle-disconnected" className={classes.button} color={showDisconnected ? "primary" : "default"} onClick={toggleDisconnected}>Show Disconnected</Button>
          <Button data-testid="toggle-unpatched" className={classes.button} color={showUnpatched ? "primary" : "default"} onClick={toggleUnpatched}>Show Unpatched</Button>
          <Tooltip title={"Hub " + (isHubConnected ? "connected" : "disconnected")}>
            <Button data-testid="hub-connected" className={classes.button} color="default" variant="outlined"><DesktopWindowsIcon className={classes.buttonIcon} /> {isHubConnected ? 1 : 0}</Button>
          </Tooltip>
          <Tooltip title={"Video Mixer " + (isMixerConnected ? "connected" : "disconnected")}>
            <Button data-testid="mixer-connected" className={classes.button} color="default" variant="outlined"><ServerIcon className={classes.buttonIcon} /> {isMixerConnected ? 1 : 0}</Button>
          </Tooltip>
          <Tooltip title={nrConnectedTallies + " connected tallies"}>
            <Button data-testid="tallies-connected" className={classes.button} color="default" variant="outlined"><WifiIcon className={classes.buttonIcon} /> {nrConnectedTallies === null ? "?" : nrConnectedTallies}</Button>
          </Tooltip>
          <Button data-testid="add-light" className={classes.button} color="primary" component={RouterLink} to="/setup/light"><AddIcon className={classes.buttonIcon} /> Add a light</Button>
          <AddPhoneButton color="primary" className={classes.button} />
        </ButtonGroup>
        <ButtonGroup size="small" variant="contained" className={classes.tools}>
          <PreServiceCheck />
          <Dimmer />
        </ButtonGroup>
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
      <Box display="flex" flexWrap="wrap" justifyContent="flex-start" alignItems="stretch" alignContent="flex-start"><>
        {tallies ? tallies.map(tally => <TallyComponent tally={tally} key={tally.name} />) : "" /* @TODO: loading */}
        <TallyCreate />
      </></Box>
    </Layout>
  )
}

export default IndexPage;