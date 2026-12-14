import React from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogProps, DialogTitle, IconButton, makeStyles, Typography, useMediaQuery, useTheme } from '@material-ui/core'
import CloseIcon from '@material-ui/icons/Close'

const useStyles = makeStyles(theme => ({
  title: {
    borderBottom: "1px solid " + theme.palette.background.default,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing(1),
    paddingRight: theme.spacing(1),
  },
  content: {
    overflow: "hidden", // the bubble on the slider glitches sometimes
  },
  actions: {
    borderTop: "1px solid " + theme.palette.background.default,
    display: "flex",
    justifyContent: "space-between",
  },
  actionsLeft: {
  },
  // from the theme: the hub's size in the hub, the dock's smaller one in the dock
  titleText: { fontSize: theme.typography.pxToRem(17), fontWeight: 700, lineHeight: 1.3, minWidth: 0, overflowWrap: "anywhere" },
}))

type FormDialogProps = {
  "data-testid": string
  label: string
  onSubmit?: () => void
  onClose: () => void
  isLoading?: boolean
} & DialogProps

function FormDialog(props: FormDialogProps) {
  // the form's own settings are not the dialog's: spread on it, the dialog would put them on the page, and its
  // onSubmit would send the form a second time as the submit bubbles up from the form
  const {label, onSubmit, onClose, isLoading, ...dialogProps} = props
  const testId = props["data-testid"]
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('xs'))
  const classes = useStyles()

  return (
    <Dialog fullWidth={true} fullScreen={fullScreen} maxWidth="sm" scroll="body" {...dialogProps} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault()
        onSubmit && onSubmit()
      }}>
        <DialogTitle className={classes.title} disableTypography={true}>
          <Typography variant="h2" className={classes.titleText}>{label}</Typography>
          <IconButton aria-label="Close Dialog" onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent className={classes.content}>
          {props.children}
        </DialogContent>
        <DialogActions className={classes.actions}>
          <Button onClick={onClose} color="default" data-testid={`${testId}-close`}>Cancel</Button>
          <Button disabled={isLoading} color="primary" variant="contained" data-testid={`${testId}-submit`} type="submit">Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default FormDialog