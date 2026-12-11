import React from 'react'
import MyTheme from './components/layout/MyTheme'
import { CssBaseline } from '@material-ui/core'
import { BrowserRouter as Router, Switch, Route } from 'react-router-dom'
import IndexPage from './pages/IndexPage'
import ConfigPage from './pages/ConfigPage'
import TallyLogPage from './pages/TallyLogPage'
import WebTallyPage from './pages/WebTallyPage'
import FlasherPage from './pages/FlasherPage'
import SetupPage from './pages/SetupPage'
import BuildLightPage from './pages/BuildLightPage'
import DockPage from './pages/DockPage'
import JoinPage from './pages/JoinPage'
import HealthPage from './pages/HealthPage'
import ObsPage from './pages/ObsPage'
import { ReloadOnNewVersion } from './hooks/useReloadOnNewVersion'

function App() {
  return (
    <Router>
      <MyTheme>
        <CssBaseline />
        <ReloadOnNewVersion />
        <Switch>
          <Route exact path="/tally/:tallyId">
            <WebTallyPage />
          </Route>
          <Route exact path="/tally/:tallyId/log">
            <TallyLogPage />
          </Route>
          <Route exact path="/config">
            <ConfigPage />
          </Route>
          <Route exact path="/flasher">
            <FlasherPage />
          </Route>
          <Route exact path="/setup/light">
            <BuildLightPage />
          </Route>
          <Route exact path="/setup/:step?">
            <SetupPage />
          </Route>
          <Route exact path="/health">
            <HealthPage />
          </Route>
          <Route exact path="/join">
            <JoinPage />
          </Route>
          <Route exact path="/obs">
            <ObsPage />
          </Route>
          <Route exact path="/dock">
            <DockPage />
          </Route>
          <Route path="/">
            <IndexPage />
          </Route>
        </Switch>
      </MyTheme>
    </Router>
  )
}

export default App;
