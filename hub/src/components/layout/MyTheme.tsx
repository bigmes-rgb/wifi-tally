import { createMuiTheme, ThemeOptions, ThemeProvider } from '@material-ui/core'
import type {} from '@material-ui/lab/themeAugmentation'
import React from 'react';
import { AMBER, AIM, BG, BLUE, DM, GREEN, LN, LN2, RED, S1, S2, S3, TX, levelFill, levelInk, levelLine, levelText } from './palette'

// exported so the dock view can derive a smaller-typed theme from the same colours
export const myThemeOptions: ThemeOptions = {
  // the colours of the X70 Head window in OBS (see palette.ts), so the two look like one family there
  palette: {
    type: "dark",
    background: {
      paper: S1,
      default: BG,
    },
    text: {
      primary: TX,
      secondary: DM,
    },
    divider: LN,
    primary: {
      main: BLUE,
      contrastText: "#fff",
    },
    secondary: {
      main: GREEN,
    },
    error: {
      main: RED,
    },
    warning: {
      main: AMBER,
    },
    info: {
      main: AIM,
      dark: "#2d6fa8",
    },
    success: {
      main: GREEN,
    },
    grey: {
      100: "#f8f9fa",
      200: "#ebebeb",
      300: "#dee2e6",
      400: "#ced4da",
      500: "#adb5bd",
      600: "#888",
      700: LN2,
      800: S3,
      900: S1,
    }
  },
  typography: {
    fontSize: 15,
    htmlFontSize: 15,
    fontFamily: '"Lato", "Roboto", "Helvetica", "Arial", sans-serif',
    fontWeightLight: 300,
    fontWeightRegular: 400,
    fontWeightMedium: 500,
    fontWeightBold: 600,
    h1: {
      fontSize: "3rem",
      letterSpacing: "0",
      fontWeight: 300,
    },
    h2: {
      fontSize: "2.5rem",
      letterSpacing: "0",
      fontWeight: 300,
    },
    h3: {
      fontSize: "2rem",
      letterSpacing: "0",
      fontWeight: 400,
    },
    h4: {
      fontSize: "1.5rem",
      letterSpacing: "0",
      fontWeight: 400,
    },
    h5: {
      fontSize: "1.25rem",
      letterSpacing: "0",
      fontWeight: 500,
    },
    h6: {
      fontSize: "1rem",
      letterSpacing: "0",
      fontWeight: 500,
    },
  },
  props: {
    // @ts-ignore MuiAlert is in Lab
    MuiAlert: {
      variant: "standard",
    },
    MuiInput: {
      color: "primary",
    },
    MuiInputLabel: {
      color: "primary",
    },
    MuiLink: {
      color: "primary",
    },
    MuiNativeSelect: {
      color: "primary",
      variant: "filled",
    },
    MuiSelect: {
      // native components have better support on mobile
      native: true,
      color: "primary",
      variant: "filled",
    },
    MuiTextField: {
      color: "primary",
      variant: "filled",
    }
  },
  overrides: {
    MuiCssBaseline: {
      "@global": {
        body: { backgroundColor: BG },
        // thin scroll bars, as OBS has them, in a dock as much as in a window
        "*::-webkit-scrollbar": { width: 12, height: 12 },
        "*::-webkit-scrollbar-track": { background: "transparent" },
        "*::-webkit-scrollbar-thumb": { background: "#3a4452", borderRadius: 6, border: "3px solid transparent", backgroundClip: "content-box" },
        "*::-webkit-scrollbar-thumb:hover": { background: "#5b6573", backgroundClip: "content-box", border: "3px solid transparent" },
        "*::-webkit-scrollbar-corner": { background: "transparent" },
      },
    },
    // cards: a line round them instead of a shadow
    MuiPaper: {
      rounded: { borderRadius: 12 },
      elevation1: { boxShadow: "none", border: "1px solid " + LN },
      elevation2: { boxShadow: "none", border: "1px solid " + LN },
    },
    MuiPopover: {
      paper: { backgroundColor: S2, border: "1px solid " + LN2, borderRadius: 10 },
    },
    MuiDialog: {
      paper: { backgroundColor: S1, border: "1px solid " + LN, borderRadius: 14 },
    },
    MuiButton: {
      root: { textTransform: "none", borderRadius: 8, fontWeight: 600, letterSpacing: "0.01em" },
      contained: {
        boxShadow: "none", backgroundColor: S2, color: TX, border: "1px solid " + LN,
        "&:hover": { boxShadow: "none", backgroundColor: S3 },
        "&:active": { boxShadow: "none" },
      },
      containedPrimary: { border: "1px solid " + BLUE, "&:hover": { backgroundColor: "#77a1f3" } },
      containedSecondary: { border: "1px solid " + GREEN },
      outlined: { borderColor: LN2 },
    },
    MuiButtonGroup: {
      contained: { boxShadow: "none" },
    },
    MuiFilledInput: {
      root: {
        backgroundColor: S2,
        borderTopLeftRadius: 8,
        borderTopRightRadius: 8,
        "&:hover": { backgroundColor: S3 },
        "&$focused": { backgroundColor: S2 },
      },
      underline: { "&:before": { borderBottomColor: LN2 } },
    },
    MuiTooltip: {
      tooltip: { backgroundColor: "#262c37", border: "1px solid " + LN2, color: TX, fontSize: "0.75rem", borderRadius: 8, padding: "6px 10px" },
    },
    MuiDivider: {
      root: { backgroundColor: LN },
    },
    // a message: a tinted card with a line round it, as the X70 Head window says things
    MuiAlert: {
      root: { borderRadius: 10, alignItems: "flex-start" },
      standardError: { backgroundColor: levelFill(3), border: "1px solid " + levelLine(3), color: levelInk(3), "& $icon": { color: levelText(3) } },
      standardWarning: { backgroundColor: levelFill(2), border: "1px solid " + levelLine(2), color: levelInk(2), "& $icon": { color: AMBER } },
      standardSuccess: { backgroundColor: levelFill(1), border: "1px solid " + levelLine(1), color: levelInk(1), "& $icon": { color: GREEN } },
      standardInfo: { backgroundColor: "#13222f", border: "1px solid #24506b", color: "#bfe6ff", "& $icon": { color: AIM } },
    },
    MuiAlertTitle: {
      root: { fontWeight: 700, color: TX },
    },
  },

}
const myTheme = createMuiTheme(myThemeOptions)

type MyThemeProps = {
  children: React.ReactNode
}

function MyTheme({children}: MyThemeProps) {
  return <ThemeProvider theme={myTheme}>{children}</ThemeProvider>
}

export default MyTheme