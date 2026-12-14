import { makeStyles, Typography } from '@material-ui/core'
import React from 'react'
import ChipLikeButton from './ChipLikeButton'

const useStyle = makeStyles((theme) => ({
  // sizes from the theme: the hub's in the hub, the OBS dock's smaller ones in the dock
  label: {
    color: theme.palette.common.white,
    fontSize: theme.typography.pxToRem(15),
    fontWeight: 600,
    lineHeight: 1.3,
    margin: 0,
    minWidth: 0,
  },
  labels: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(0.75),
  },
  toggle: { flexShrink: 0 },
}))
type TallySettingsFieldProps = {
  label: string
  testId: string
  isDefault: boolean
  children?: React.ReactNode
  className?: string
  onChange: (isDefault: boolean) => void
}

function TallySettingsField({label, testId, isDefault, children, className, onChange}:TallySettingsFieldProps) {
  const classes = useStyle()

  return <div className={className}>
    <div className={classes.labels}>
      <Typography component="h3" className={classes.label}>{label}</Typography>
      <ChipLikeButton data-testid={`${testId}-toggle`} size="small" selected={isDefault} onClick={() => onChange(!isDefault)} className={classes.toggle}>{isDefault ? "default" : "custom"}</ChipLikeButton>
    </div>
    {children}
  </div>
}

export default TallySettingsField