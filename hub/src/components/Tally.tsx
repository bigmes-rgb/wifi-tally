import React from 'react'
import ChannelSelector from '../components/ChannelSelector'
import { Tally as TallyType } from '../domain/Tally'
import useChannels from '../hooks/useChannels'
import useHubInfo from '../hooks/useHubInfo'
import { channelLabel } from '../lib/preService'
import useProgramPreview from '../hooks/useProgramPreview'
import { socket } from '../hooks/useSocket'
import { alpha, IconButton, makeStyles, Paper, Tooltip } from '@material-ui/core'
import CloseIcon from '@material-ui/icons/Close'
import UsbIcon from '@material-ui/icons/Usb'
import SystemUpdateAltIcon from '@material-ui/icons/SystemUpdateAlt'
import TallyMenu from './TallyMenu'
import { HealthBadge, SignalBars } from './health/LightHealthView'
import useLightHealth from '../hooks/useLightHealth'
import { Link as RouterLink } from 'react-router-dom'
import { AMBER, DM, GREEN, LN, LN2, RED, TX, levelFill, levelInk, levelLine, tint } from './layout/palette'


const stripe = (colour: string) => ({ "&::before": { background: colour } })

const useStyles = makeStyles(theme => {
    return {
        tally: {
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            minWidth: 0,
            transition: "border-color 150ms",
        },
        inProgram: { borderColor: alpha(RED, 0.65) },
        inPreview: { borderColor: alpha(GREEN, 0.55) },
        unpatched: { borderStyle: "dashed", borderColor: LN2 },
        tallyHead: {
            position: "relative",
            display: "flex",
            alignItems: "center",
            gap: theme.spacing(1),
            padding: theme.spacing(1.25, 0.5, 1.25, 2.25),
            // the stripe on the left: the light's colour right now
            "&::before": {
                content: '""', position: "absolute", left: 7, top: 12, bottom: 12, width: 3, borderRadius: 2,
                background: "rgba(255,255,255,0.14)",
            },
        },
        headProgram: { background: tint(RED, 0.4, 0.16), ...stripe(RED) },
        headPreview: { background: tint(GREEN, 0.3, 0.1), ...stripe(GREEN) },
        headOffline: { color: DM, "&::before": { background: "rgba(255,255,255,0.06)" } },
        tallyHeadTitle:  {
            flexGrow: 1,
            minWidth: 0,
        },
        tallyName: {
            fontSize: "1rem",
            fontWeight: 700,
            lineHeight: 1.3,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        // the switcher input the light stands for, readable at a glance across the room
        tallyInput: {
            fontSize: "0.78rem",
            lineHeight: 1.3,
            opacity: 0.75,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        tag: {
            flexShrink: 0,
            padding: "2px 7px",
            borderRadius: 4,
            fontSize: "0.62rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            lineHeight: 1.4,
            color: "#fff",
        },
        tagLive: { background: RED },
        tagNext: { background: GREEN },
        tallyHeadIcon: {
            flexShrink: 0,
        },
        tallyBody: {
            padding: theme.spacing(1.5, 2),
            borderTop: "1px solid " + LN,
            flexGrow: 1,
            // the input picker: one tidy field, no room under it
            "& .MuiInputBase-root": { marginBottom: 0, fontSize: "0.92rem" },
            "& select": { paddingTop: 10, paddingBottom: 10 },
        },
        tallyFoot: {
            display: "flex",
            alignItems: "center",
            gap: theme.spacing(1),
            padding: theme.spacing(1, 2),
            borderTop: "1px solid " + LN,
            fontSize: "0.75rem",
            color: DM,
        },
        footState: {
            display: "flex",
            alignItems: "center",
            gap: 7,
            flexGrow: 1,
            fontWeight: 600,
            textTransform: "capitalize",
        },
        footDot: { width: 7, height: 7, borderRadius: 4, background: "#4a5464", flexShrink: 0 },
        footOn: { color: TX, "& $footDot": { background: GREEN } },
        footMissing: { color: AMBER, "& $footDot": { background: AMBER } },
        footSignal: { display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0, whiteSpace: "nowrap" },
        footAddress: {
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            opacity: 0.85,
        },
        // a slim band between body and foot: something about this light's program wants doing
        programNote: {
            display: "flex",
            alignItems: "center",
            gap: theme.spacing(1),
            padding: theme.spacing(0.75, 2),
            borderTop: "1px solid " + levelLine(2),
            fontSize: "0.75rem",
            color: levelInk(2),
            backgroundColor: levelFill(2),
            "& svg": { color: AMBER },
        },
        // why this light went away lately, in one line, to its place on the Health page
        healthBand: {
            display: "flex",
            alignItems: "center",
            borderTop: "1px solid " + levelLine(2),
            color: levelInk(2),
            backgroundColor: levelFill(2),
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
            color: levelInk(3),
            borderTopColor: levelLine(3),
            backgroundColor: levelFill(3),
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
    const isActive = tally.isActive()
    if (!tally.isPatched()) {
        classRoot.push(classes.unpatched)
        dataColor = "unpatched"
    } else if (programs && tally.isIn(programs)) {
        classRoot.push(classes.inProgram)
        dataColor = "program"
    } else if (previews && tally.isIn(previews)) {
        classRoot.push(classes.inPreview)
        dataColor = "preview"
    }
    // the head takes the light's colour while the light is there to show it
    if (isActive && dataColor === "program") classHead.push(classes.headProgram)
    else if (isActive && dataColor === "preview") classHead.push(classes.headPreview)
    else if (!isActive) classHead.push(classes.headOffline)
    const tag = isActive && dataColor === "program" ? "live" : isActive && dataColor === "preview" ? "next" : null

    return (<>
        <Paper data-color={dataColor} data-isactive={isActive} className={classRoot.join(" ")} data-testid={`tally-${tally.name}`}>
            <div className={classHead.join(" ")}><>
                <div className={classes.tallyHeadTitle}>
                    <div className={classes.tallyName}>{tally.name}</div>
                    <div className={classes.tallyInput} data-testid={`tally-${tally.name}-input`}>{tally.isPatched() ? channelLabel(tally.channelId, channels || []) : "No input"}</div>
                </div>
                {tag && <span className={[classes.tag, tag === "live" ? classes.tagLive : classes.tagNext].join(" ")}>{tag}</span>}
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
            <div className={classes.tallyFoot}>
                <span className={[classes.footState, isActive ? (tally.isMissing() ? classes.footMissing : classes.footOn) : ""].join(" ")} data-testid={`tally-${tally.name}-state`}>
                    <span className={classes.footDot} />{ isActive ? (tally.isMissing() ? "missing": "connected") : "disconnected" }
                </span>
                {health?.rssi !== undefined && isActive && <span className={classes.footSignal} title={`Wi-Fi signal: ${health.signal}`} data-testid={`tally-${tally.name}-signal`}><SignalBars rssi={health.rssi} size={13} />{health.rssi} dBm</span>}
                {tally.isUdpTally() && tally.address && tally.port && (<span className={classes.footAddress} title={`${tally.address}:${tally.port}`}>{tally.address}</span>)}
                {tally.isWebTally() && <span className={classes.footAddress}>Phone or browser</span>}
            </div>
        </Paper>
    </>)
}


export default Tally;
