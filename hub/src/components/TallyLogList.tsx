import { makeStyles } from '@material-ui/core'
import { AIM, AMBER, levelFill, levelInk, LN, RED } from './layout/palette'
import React from 'react'
import LogType from '../domain/Log'

const useStyles = makeStyles(theme => ({
  logLine: {
    fontFamily: "monospace", // @TODO: should be part of the theme
    padding: theme.spacing(1, 2),
    borderBottom: "1px solid " + LN,
    borderLeft: "3px solid transparent",
    "&:last-child": { borderBottom: "none" },
  },
  dense: {
    padding: theme.spacing(0.5, 1.5),
    fontSize: "0.72rem",
    lineHeight: 1.35,
    wordBreak: "break-word",
  },
  // a tint and a line at the left, so the words stay readable on the dark page
  bgStatus: {
    backgroundColor: "#13222f",
    borderLeftColor: AIM,
    color: "#bfe6ff",
  },
  bgError: {
    backgroundColor: levelFill(3),
    borderLeftColor: RED,
    color: levelInk(3),
  },
  bgWarning: {
    backgroundColor: levelFill(2),
    borderLeftColor: AMBER,
    color: levelInk(2),
  },
  logDate: {
    opacity: "0.65",
    fontSize: "0.8em",
  },
}))

const severityOf = (log: LogType) => log.isWarning() ? "warning" : (log.isError() ? "error" : (log.isStatus() ? "status" : "info"))

// A light's log lines, coloured by how serious they are: on the light's Logs page, and in the OBS dock (dense).
function TallyLogList({ logs, dense }: { logs?: LogType[], dense?: boolean }) {
  const classes = useStyles()
  if (!logs) return null
  return <>
    {logs.map((log, idx) => {
      const classNames = [classes.logLine, dense ? classes.dense : ""]
      if (log.isWarning()) classNames.push(classes.bgWarning)
      else if (log.isError()) classNames.push(classes.bgError)
      else if (log.isStatus()) classNames.push(classes.bgStatus)
      return <div data-testid={`log-line-${idx}`} data-severity={severityOf(log)} key={idx} className={classNames.join(" ")}>
        <time className={classes.logDate}>{dense ? log.dateTime.toLocaleTimeString() : log.dateTime.toISOString()}</time><div>{log.message}</div>
      </div>
    })}
  </>
}

export default TallyLogList
