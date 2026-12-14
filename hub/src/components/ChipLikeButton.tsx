import { Button, ButtonProps, alpha, lighten, makeStyles } from '@material-ui/core'
import React from 'react'

const useStyles = makeStyles(theme => ({
  // in em of a size from the theme, so it is smaller in the OBS dock's smaller type
  root: {
    padding: "0 1.1em",
    height: "2.2em",
    minWidth: 0,
    borderRadius: "1.2em",
    textTransform: "none",
    fontWeight: "normal",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    fontSize: theme.typography.pxToRem(13),
  },
  contained: {
    color: theme.palette.common.white,
    backgroundColor: alpha(theme.palette.common.white, 0.25),
    "&:hover, &:focus, &:active": {
      backgroundColor: alpha(theme.palette.common.white, 0.4),
    }
  },
  containedPrimary: {
    color: theme.palette.getContrastText(theme.palette.primary.main),
    backgroundColor: theme.palette.primary.main,
    "&:hover, &:focus, &:active": {
      backgroundColor: lighten(theme.palette.primary.main, 0.25),
    },
    "&.Mui-disabled": {
      backgroundColor: alpha(theme.palette.primary.main, 0.4),
    },
  },
  containedSecondary: {
    color: theme.palette.getContrastText(theme.palette.secondary.main),
    backgroundColor: theme.palette.secondary.main,
    "&:hover, &:focus, &:active": {
      backgroundColor: lighten(theme.palette.secondary.main, 0.25),
    },
    "&.Mui-disabled": {
      backgroundColor: alpha(theme.palette.secondary.main, 0.4),
    },
  }
}))

type ChipLikeButtonProps = {
  selected: boolean
} & ButtonProps

// A button that looks like a [Chip](https://material-ui.com/components/chips/#chip)
function ChipLikeButton(props: ChipLikeButtonProps) {
  const classes = useStyles()

  return (<Button data-selected={props.selected} variant="contained" disableElevation={true} color={props.selected ? "primary" : "default" } classes={classes} {...props} />)
}

export default ChipLikeButton