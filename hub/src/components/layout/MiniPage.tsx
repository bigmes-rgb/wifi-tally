import { Container, makeStyles, Paper, Typography } from '@material-ui/core'
import React from 'react'


const useStyles = makeStyles(theme => {
  return {
    root: {
      marginBottom: theme.spacing(2),
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: theme.spacing(1),
      minHeight: 56,
      padding: theme.spacing(1, 1.5, 1, 2.5),
      borderBottom: "1px solid " + theme.palette.divider,
    },
    title: {
      margin: 0,
      fontSize: "1.15rem",
      fontWeight: 700,
      letterSpacing: "0.005em",
      lineHeight: 1.3,
    },
    content: (props: any) => ({
      padding: theme.spacing(2, props.contentPadding || 2.5),
    })
  }
})

type MiniPageProps = {
  title?: string,
  addHeaderContent?: React.ReactNode
  contentPadding?: string
  testId?: string
  // pages with a wide drawing can ask for more room
  maxWidth?: "sm" | "md"
  children: React.ReactNode
}

function MiniPage({ title, addHeaderContent, contentPadding, testId, maxWidth = "sm", children }: MiniPageProps) {
  const classes = useStyles({
    contentPadding
  })

  return(
    <Container className={classes.root} maxWidth={maxWidth} data-testid={testId}>
      <Paper>
        <div className={classes.header}>
          <Typography variant="h2" className={classes.title}>{title}</Typography>
          {addHeaderContent}
        </div>
        <div className={classes.content}>{children}</div>
      </Paper>
    </Container>
  )
}

export default MiniPage