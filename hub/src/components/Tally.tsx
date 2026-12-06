import React from 'react'
import ChannelSelector from '../components/ChannelSelector'
import { Tally as TallyType } from '../domain/Tally'
import useChannels from '../hooks/useChannels'
import useHubInfo from '../hooks/useHubInfo'
import { channelLabel } from '../lib/preService'
import useProgramPreview from '../hooks/useProgramPreview'
import { socket } from '../hooks/useSocket'
import { fade, IconButton, makeStyles, Paper, Tooltip } from '@material-ui/core'
import CloseIcon from '@material-ui/icons/Close'
import UsbIcon from '@material-ui/icons/Usb'
import SystemUpdateAltIcon from '@material-ui/icons/SystemUpdateAlt'
import TallyMenu from './TallyMenu'
import { HealthBadge } from './health/LightHealthView'
import useLightHealth from '../hooks/useLightHealth'
import { Link as RouterLink } from 'react-router-dom'


const useStyles = makeStyles(theme => {
    return {
        tally: {
            border: "solid 1px " + theme.palette.grey[800],
            width: "250px",
            margin: theme.spacing(1),
            backgroundColor: theme.palette.grey[700],
            overflow: "hidden",
        },
        borderInPreview: {
            borderColor: theme.palette.success.main,
        },
        borderInProgram: {
            borderColor: theme.palette.error.main,
        },
        borderUnpatched: {
            borderColor: theme.palette.grey[500],
        },
        bgInPreview: {
            backgroundColor: theme.palette.success.main,
        },
        bgInProgram: {
            backgroundColor: theme.palette.error.main,
        },
        bgUnpatched: {
            backgroundColor: theme.palette.grey[500],
        },
        tallyHead: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: theme.spacing(1, 1, 1, 2),
            borderBottom: "1px solid " + theme.palette.grey[800],
        },
        tallyHeadTitle:  {
            minWidth: 0,
        },
        tallyName: {
            fontSize: "1rem",
            lineHeight: 1.3,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        // the switcher input the light stands for, readable at a glance across the room
        tallyInput: {
            fontSize: "0.75rem",
            lineHeight: 1.3,
            opacity: 0.85,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        tallyHeadIcon: {

        },
        tallyBody: {
            padding: theme.spacing(2)
        },
        tallyFoot: {
            padding: theme.spacing(1, 2),
            borderTop: "1px solid " + theme.palette.grey[800],
            fontSize: "0.75rem",
            display: "flex",
            justifyContent: "space-between",
            width: "100%",
            textTransform: "uppercase",
            fontWeight: "bold",
        },
        tallyFootMissing: {
            backgroundColor: theme.palette.warning.main,
            color: theme.palette.getContrastText(theme.palette.warning.main)
        },
        tallyFootItem: {
            textAlign: "center",
            flexGrow: 1,
        },
        // a slim band between body and foot: something about this light's program wants doing
        programNote: {
            display: "flex",
            alignItems: "center",
            gap: theme.spacing(1),
            padding: theme.spacing(0.75, 2),
            borderTop: "1px solid " + theme.palette.grey[800],
            fontSize: "0.75rem",
            color: theme.palette.warning.light,
            backgroundColor: fade(theme.palette.warning.main, 0.12),
        },
        // why this light went away lately, in one line, to its place on the Health page
        healthBand: {
            display: "flex",
            alignItems: "center",
            borderTop: "1px solid " + theme.palette.grey[800],
            color: theme.palette.warning.light,
            backgroundColor: fade(theme.palette.warning.main, 0.12),
        },
        healthNote: {
            flexGrow: 1,
            display: "flex",
            alignItems: "center",
            gap: theme.spacing(1),
            padding: theme.spacing(0.75, 0, 0.75, 2),
            fontSize: "0.75rem",
            textDecoration: "none",
            color: "inherit",
            lineHeight: 1.35,
        },
        healthClear: {
            margin: theme.spacing(0, 0.75),
            fontSize: "0.95rem",
            color: "inherit",
            opacity: 0.75,
            "&:hover": { opacity: 1 },
        },
        healthProblem: {
            color: theme.palette.error.light,
            backgroundColor: fade(theme.palette.error.main, 0.15),
        },
        programNoteIcon: {
            fontSize: "1rem",
        },
    }
})

type TallyProps = {
    tally: TallyType
    className?: string
}

function Tally({ tally, className }: TallyProps) {
    const channels = useChannels()
    const hub = useHubInfo()
    const [programs, previews] = useProgramPreview()
    const lightHealth = useLightHealth()
    const health = tally.isUdpTally() ? lightHealth?.get(tally.name) : undefined
    const classes = useStyles()

    const patchTally = function (tally, channel) {
        socket.emit('tally.patch', tally.name, tally.type, channel)
    }

    const classRoot: string[] = []
    className && classRoot.push(className)
    classRoot.push(classes.tally)
    const classHead = [classes.tallyHead]
    let dataColor = "idle"
    let isActive = false
    if (!tally.isPatched()) {
        classRoot.push(classes.borderUnpatched)
        dataColor = "unpatched"
    } else if (programs && tally.isIn(programs)) {
        classRoot.push(classes.borderInProgram)
        dataColor = "program"
    } else if (previews && tally.isIn(previews)) {
        classRoot.push(classes.borderInPreview)
        dataColor = "preview"
    }
    if (tally.isActive()) {
        isActive = true
        if (!tally.isPatched()) {
            classHead.push(classes.bgUnpatched)
        } else if (programs && tally.isIn(programs)) {
            classHead.push(classes.bgInProgram)
        } else if (previews && tally.isIn(previews)) {
            classHead.push(classes.bgInPreview)
        }
    }

    return (<>
        <Paper data-color={dataColor} data-isactive={isActive} className={classRoot.join(" ")} data-testid={`tally-${tally.name}`}>
            <div className={classHead.join(" ")}><>
                <div className={classes.tallyHeadTitle}>
                    <div className={classes.tallyName}>{tally.name}</div>
                    <div className={classes.tallyInput} data-testid={`tally-${tally.name}-input`}>{tally.isPatched() ? channelLabel(tally.channelId, channels || []) : "No input"}</div>
                </div>
                <TallyMenu className={classes.tallyHeadIcon} tally={tally} />
            </></div>
            <div className={classes.tallyBody}>
                <ChannelSelector value={tally.channelId} channels={channels} onChange={value => patchTally(tally, value)} />
            </div>
            {tally.isUdpTally() && tally.isConnected() && hub?.programStamp && tally.program !== hub.programStamp && (
                tally.program === undefined
                    ? <div className={classes.programNote} title="This light predates updates over the network. Bring it to this computer once and press Install now in Build a light; after that it updates from here." data-testid={`tally-${tally.name}-program`}>
                        <UsbIcon className={classes.programNoteIcon} /><span>Needs a USB install once</span>
                      </div>
                    : <div className={classes.programNote} title="This light runs an older program than the hub has. Press Update lights at the top of the page." data-testid={`tally-${tally.name}-program`}>
                        <SystemUpdateAltIcon className={classes.programNoteIcon} /><span>Newer program available</span>
                      </div>
            )}
            {health && health.status !== "ok" && (
                <div className={[classes.healthBand, health.status === "problem" ? classes.healthProblem : ""].join(" ")}>
                    <RouterLink to={`/health#light-${tally.name}`} className={classes.healthNote} title={health.advice || health.headline} data-testid={`tally-${tally.name}-health`}>
                        <HealthBadge health={health} onColour /><span>{health.headline}</span>
                    </RouterLink>
                    {health.lastHour > 0 && <Tooltip title="Clear: the light is fine now. What happened stays on the Health page.">
                        <IconButton size="small" className={classes.healthClear} onClick={() => socket.emit('health.clear', tally.name)} aria-label={`Clear ${tally.name}'s warning`} data-testid={`tally-${tally.name}-health-clear`}>
                            <CloseIcon fontSize="inherit" />
                        </IconButton>
                    </Tooltip>}
                </div>
            )}
            <div className={classes.tallyFoot + (tally.isActive() && tally.isMissing() ? " " + classes.tallyFootMissing : "")}>
                <div className={classes.tallyFootItem}>{ tally.isActive() ? (tally.isMissing() ? "missing": "connected") : "disconnected" }</div>
                {tally.isUdpTally() && tally.address && tally.port && (<div className={classes.tallyFootItem}>{tally.address}:{tally.port}</div>)}
            </div>
        </Paper>
    </>)
}


export default Tally;
