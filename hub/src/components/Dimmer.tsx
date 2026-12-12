import { Button, ButtonProps, Divider, FormControlLabel, makeStyles, Popover, Switch, Tooltip, Typography } from '@material-ui/core'
import Brightness6Icon from '@material-ui/icons/Brightness6'
import React, { useEffect, useRef, useState } from 'react'
import BrightnessSlider from './config/BrightnessSlider'
import { useDimmer, useLightsOff } from '../hooks/useConfiguration'
import { socket } from '../hooks/useSocket'

const useStyles = makeStyles(theme => ({
  button: {
    textTransform: "none",
    whiteSpace: "nowrap",
  },
  // dimmed lights are easy to forget: the button says so until they are back at full
  // (doubled, "&&", so it wins over the quiet look the top bars give their tools)
  dimmed: { "&&": {
    backgroundColor: theme.palette.warning.main,
    color: "#1a1205",
    "&:hover": { backgroundColor: theme.palette.warning.light },
  } },
  // switched off is easier still to forget, and it stops the lights in a service: red, and it says OFF
  off: { "&&": {
    backgroundColor: theme.palette.error.main,
    color: "#fff",
    "&:hover": { backgroundColor: theme.palette.error.light },
  } },
  icon: { marginRight: theme.spacing(1) },
  divider: { margin: theme.spacing(2, 0, 1.5) },
  offHelp: { marginTop: theme.spacing(0.5) },
  compactValue: { marginLeft: theme.spacing(0.5), fontSize: "0.75rem" },
  popover: { padding: theme.spacing(2), width: 320, maxWidth: "calc(100vw - 16px)" },
  // room for the slider's value bubble above the thumb
  slider: { marginTop: theme.spacing(2), padding: theme.spacing(0, 1) },
  actions: { display: "flex", justifyContent: "flex-end", marginTop: theme.spacing(1) },
}))

export const MIN_DIMMER = 10

// One brightness for every light at once, on top of each light's own settings: dim for an evening service,
// back to full afterwards. Below it, "All lights off", for when another church uses the room and its cameras
// without ACC Tally. Lives in the Tallies page's toolbar and the OBS dock (ButtonGroup passes its props through).
type DimmerProps = ButtonProps & { compact?: boolean }

function Dimmer({ compact, ...buttonProps }: DimmerProps) {
  const classes = useStyles()
  const fromHub = useDimmer()
  const lightsOff = useLightsOff() === true
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [draft, setDraft] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  // the hub confirmed a value: show that one
  useEffect(() => { setDraft(null) }, [fromHub])
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  const value = draft ?? fromHub ?? 100
  const dimmed = value < 100
  // a dragged slider sends its last value, not every step
  const change = (next: number) => {
    setDraft(next)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => socket.emit('config.change.dimmer', next), 150)
  }

  const { className, ...rest } = buttonProps
  const label = lightsOff ? (compact ? "OFF" : " Lights off") : compact ? (dimmed ? `${value}%` : null) : ` ${value}%`
  return <>
    <Tooltip title={lightsOff ? "All lights are switched off" : dimmed ? `All lights dimmed to ${value}%` : "Brightness of all lights"}>
      <Button {...rest} className={[className, classes.button, lightsOff ? classes.off : dimmed ? classes.dimmed : ""].join(" ")} onClick={e => setAnchor(e.currentTarget)} data-testid="dimmer" data-dimmed={dimmed} data-off={lightsOff}>
        <Brightness6Icon className={compact ? undefined : classes.icon} fontSize="small" />{compact ? (label ? <span className={classes.compactValue}>{label}</span> : null) : label}
      </Button>
    </Tooltip>
    <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "left" }} classes={{ paper: classes.popover }}>
      <Typography variant="subtitle2">Brightness of all lights</Typography>
      <Typography variant="body2" color="textSecondary">
        On top of each light's own settings. Dim them for an evening service and set them back to full afterwards; the button stays amber while they are dimmed.
      </Typography>
      <div className={classes.slider}>
        <BrightnessSlider value={value} testId="dimmer-slider" onChange={change} minValue={MIN_DIMMER} minMessage={`${MIN_DIMMER}% is as dim as it goes: a light must stay visible.`} />
      </div>
      <div className={classes.actions}>
        <Button size="small" color="primary" disabled={!dimmed} onClick={() => change(100)} data-testid="dimmer-full">Full brightness</Button>
      </div>
      <Divider className={classes.divider} />
      <FormControlLabel
        control={<Switch checked={lightsOff} onChange={e => socket.emit('config.change.lightsOff', e.target.checked)} color="secondary" inputProps={{ "data-testid": "lights-off" } as any} />}
        label={<Typography variant="subtitle2">All lights off</Typography>} />
      <Typography variant="body2" color="textSecondary" className={classes.offHelp}>
        For when the room is used without ACC Tally: every light goes dark until you switch them on again. Flashing a light still works. The pre-service check reminds you before the next service.
      </Typography>
    </Popover>
  </>
}

export default Dimmer
