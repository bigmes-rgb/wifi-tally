import { Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, makeStyles, Typography } from '@material-ui/core'
import CloseIcon from '@material-ui/icons/Close'
import React from 'react'
import { Tally } from '../../domain/Tally'
import { socket } from '../../hooks/useSocket'
import type { LightHealthSummary } from '../../tally/LightHealth'
import { LightHealthDetails } from '../health/LightHealthView'

const useStyles = makeStyles(theme => ({
  title: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: theme.spacing(1) },
}))

// A light's health inside the OBS dock: the whole pane, with its log one tap away
function DockHealthDialog({ tally, health, onClose, onLog }: { tally: Tally, health?: LightHealthSummary, onClose: () => void, onLog: () => void }) {
  const classes = useStyles()
  return <Dialog open fullScreen onClose={onClose} data-testid="dock-health">
    <DialogTitle disableTypography className={classes.title}>
      <Typography variant="subtitle1" component="h2">{tally.name}'s health</Typography>
      <IconButton size="small" onClick={onClose} aria-label="Close" data-testid="dock-health-close"><CloseIcon /></IconButton>
    </DialogTitle>
    <DialogContent dividers>
      {health
        ? <LightHealthDetails health={health} />
        : <Typography variant="body2" color="textSecondary">Nothing heard from this light since the hub started.</Typography>}
    </DialogContent>
    <DialogActions>
      <Button onClick={onLog} data-testid="dock-health-log">Its log</Button>
      {(health?.lastHour || 0) > 0 && <Button onClick={() => socket.emit('health.clear', tally.name)} data-testid="dock-health-clear">Clear warning</Button>}
      <Button onClick={onClose} color="primary">Close</Button>
    </DialogActions>
  </Dialog>
}

export default DockHealthDialog
