import { Button, Dialog, DialogActions, DialogContent, DialogTitle, makeStyles, Paper, TextField, Tooltip, Typography } from '@material-ui/core'
import { Alert } from '@material-ui/lab'
import React, { useState } from 'react'
import useChannels from '../hooks/useChannels'
import { socket } from '../hooks/useSocket'
import useTallies from '../hooks/useTallies'
import ChannelSelector from './ChannelSelector'
import { AddPhoneDialog } from './AddPhone'
import AddIcon from '@material-ui/icons/Add'

const useStyles = makeStyles(theme => {
  return {
    root: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: "dashed 1px " + theme.palette.grey[700],
      borderRadius: 12,
      minHeight: 150,
      padding: theme.spacing(2),
      overflow: "hidden",
      background: "transparent",
      boxShadow: "none",
      color: theme.palette.text.secondary,
      transition: "border-color 150ms, color 150ms, background-color 150ms",
      "&:hover": { borderColor: theme.palette.primary.main, color: theme.palette.text.primary, background: "rgba(91,141,239,0.06)" },
    },
    alert: {
      marginBottom: theme.spacing(2),
    },
    formWrapper: {
      margin: "0 auto",
      maxWidth: "250px",
    },
    mb: {
      marginBottom: theme.spacing(2),
    }
  }
})

const createTally = function (tallyName, channelId) {
  socket.emit('tally.create', tallyName, channelId || undefined)
}

type TallyCreatePopupProps = {
  classes: Record<string, string>
  open: boolean
  onClose: () => void
}

const maxLength = 26 // same as "tally.name" in tally

function TallyCreatePopup({classes, open, onClose}: TallyCreatePopupProps) {
  const channels = useChannels()
  const tallies = useTallies()
  const [channelId, setChannelId] = useState<string>(undefined)
  const [name, setName] = useState<string>("");
  const hasUdpTally = !!tallies?.find(tally => tally.isUdpTally())
  
  let errorMessage = ""
  if (name === "") {
    errorMessage = "Please enter a name"
  } else if (name.length > maxLength) {
    errorMessage = `name must not be longer than ${maxLength} characters`
  } else if (tallies?.find(tally => tally.name === name)) {
    errorMessage = `a tally with the name ${name} already exists`
  }

  function handleCreate() {
    console.log(channelId)
    createTally(name, channelId)
    onClose()
  }

  return (
    <Dialog data-testid="tally-create-popup" maxWidth="xs" open={open} onClose={onClose}>
      <DialogTitle>Add by name</DialogTitle>
      <DialogContent>
        { !hasUdpTally ? (
          <Alert className={classes.alert} severity="warning" variant="outlined" data-testid="tally-create-warning">
            Hardware-Tallies, based on ESP8266, will automatically register and should not
            be created via this form.
          </Alert>
        ) : "" }
        <Typography paragraph>A tally light in any browser: a computer or a tablet. For a phone, the code is quicker.</Typography>

        <div className={classes.formWrapper}>
          <TextField
            className={classes.mb}
            data-testid="tally-create-name"
            label="Name" 
            value={name} 
            onChange={(e) => setName(e.target.value)}
            autoFocus={true}
          />
          <ChannelSelector value={channelId} channels={channels} onChange={setChannelId} />
        </div>
        
        <DialogActions>
          <Button onClick={onClose} color="default" data-testid="tally-create-cancel">Cancel</Button>
          <Tooltip title={errorMessage}><div>
            <Button disabled={!!errorMessage} color="primary" variant="contained" data-testid="tally-create-ok" onClick={handleCreate}>Create</Button>
          </div></Tooltip>
        </DialogActions>
      </DialogContent>
    </Dialog>
  )
}

// The last card in the list: add a phone with the code, or (a click further) a browser by name
function TallyCreate() {
  const classes = useStyles()
  const [phoneOpen, setPhoneOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <Paper variant="outlined" className={classes.root}>
      <Button color="inherit" startIcon={<AddIcon />} onClick={() => setPhoneOpen(true)} data-testid={`tally-create`}>Add a phone</Button>
      <AddPhoneDialog open={phoneOpen} onClose={() => setPhoneOpen(false)} onManual={() => { setPhoneOpen(false); setModalOpen(true) }} />
      <TallyCreatePopup open={modalOpen} onClose={() => setModalOpen(false)} classes={classes} />
    </Paper>
  )
}

export default TallyCreate
