import { Button, Divider, ListItemIcon, ListItemText, makeStyles, Menu, MenuItem, Tooltip, Typography } from '@material-ui/core'
import SettingsOutlinedIcon from '@material-ui/icons/SettingsOutlined'
import React, { useState } from 'react'
import { NAV, NavItem } from '../layout/Layout'

// The whole hub in a window of its own, beside OBS. OBS lets a custom browser dock open windows (OBS 27 and later)
// and keeps one above its own window, as the X70 Head window is; in a browser it is a window or a tab. There is one
// hub window: opening another page from the dock moves that window to it and brings it forward.
export const HUB_WINDOW = "acc-tally-hub"
export function openHub(path: string) {
  const opened = window.open(path, HUB_WINDOW, "width=1180,height=800")
  if (opened) opened.focus()
}

const useStyles = makeStyles(theme => ({
  // the whole list without scrolling, in a short dock too: it may cover the dock's top bar to fit
  paper: { minWidth: 210, maxWidth: "calc(100vw - 16px)", maxHeight: "calc(100% - 16px)" },
  // a heading, not an action: disabled so the keyboard starts on the first page, but not greyed out
  head: { display: "block", minHeight: 0, padding: theme.spacing(0.75, 2, 1), opacity: "1 !important" },
  headTitle: { fontWeight: 600, fontSize: "0.85rem", lineHeight: 1.3 },
  headDetail: { fontSize: "0.7rem", color: theme.palette.text.secondary },
  icon: { minWidth: 30 },
  item: { paddingTop: 3, paddingBottom: 3, minHeight: 0 },
  text: { margin: "1px 0" },
  divider: { margin: "4px 0" },
  "@media (max-height: 320px)": {
    headDetail: { display: "none" },
    head: { paddingBottom: 4 },
  },
}))

// the dock's ⚙: the hub's pages, as its side bar lists them, each opening in the hub's window
function DockHubMenu({ className }: { className?: string }) {
  const classes = useStyles()
  const [anchor, setAnchor] = useState<Element | null>(null)
  const go = (path: string) => { setAnchor(null); openHub(path) }
  const rows: React.ReactNode[] = []
  NAV.forEach((entry, n) => {
    if (typeof entry === "string") {
      if (n > 0) rows.push(<Divider key={`group-${entry}`} className={classes.divider} />)
      return
    }
    const page = entry as NavItem
    const Icon = page.icon
    rows.push(<MenuItem key={page.to} className={classes.item} onClick={() => go(page.to)} data-testid={`dockhub-${page.testId.replace(/^nav-/, "")}`}>
      <ListItemIcon className={classes.icon}><Icon fontSize="small" /></ListItemIcon>
      <ListItemText primary={page.label} className={classes.text} />
    </MenuItem>)
  })
  return <>
    <Tooltip title="The hub: settings and every page">
      <Button className={className} onClick={e => setAnchor(e.currentTarget)} aria-label="Open the hub" aria-haspopup="true" data-testid="dockhub-open">
        <SettingsOutlinedIcon fontSize="small" />
      </Button>
    </Tooltip>
    <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} classes={{ paper: classes.paper }}
      getContentAnchorEl={null} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}
      data-testid="dockhub-menu">
      <MenuItem disabled className={classes.head}>
        <Typography className={classes.headTitle}>Open the hub</Typography>
        <Typography className={classes.headDetail}>In a window of its own, above OBS</Typography>
      </MenuItem>
      {rows}
    </Menu>
  </>
}

export default DockHubMenu
