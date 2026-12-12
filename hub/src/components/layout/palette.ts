import { alpha } from '@material-ui/core'

// One set of colours for everything ACC Tally shows in OBS: the hub, the dock, the dialogs. They are the colours of
// the X70 Head window in OBS, so the two tools look like one family next to each other in the same OBS.
export const BG = "#0f1217"  // behind everything
export const S1 = "#161a21"  // a card, the top bar, the page list
export const S2 = "#1e232c"  // a row or a field on a card
export const S3 = "#262c37"  // hover
export const LN = "#2a313c"  // lines and borders
export const LN2 = "#3a4452" // a border under the mouse
export const TX = "#eef1f5"  // text
export const DM = "#8e98a7"  // quiet text

// what the lights show: on air, next; and what wants attention
export const RED = "#ff5d52"
export const GREEN = "#4cd08a"
export const AMBER = "#ffb347"
// ACC Tally's own colour: buttons that do the main thing, the selected page, links
export const BLUE = "#5b8def"
export const AIM = "#5cc8ff"

// a level: 0 neutral, 1 good, 2 attention, 3 problem (as the X70 Head window has them)
export type Level = 0 | 1 | 2 | 3
export const levelText = (l: Level) => ["#8e98a7", "#4cd08a", "#ffb347", "#ff7a70"][l]
export const levelFill = (l: Level) => [S2, "#11291c", "#2a2113", "#2b1514"][l]
export const levelLine = (l: Level) => [LN, "#2e6b48", "#5b4520", "#6b2a25"][l]
// words on a level's fill, a little lighter than its text colour
export const levelInk = (l: Level) => [TX, "#b8f0cf", "#ffd9a0", "#ffb0a8"][l]

// the tint of a light on air or next, for a card or a row
export const tint = (colour: string, from: number, to: number) => `linear-gradient(160deg, ${alpha(colour, from)}, ${alpha(colour, to)})`
