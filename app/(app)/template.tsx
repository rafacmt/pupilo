import { type ReactNode, ViewTransition } from 'react'

/** Mounted again on every navigation inside the menu, so the page that leaves fades out before the next one fades in (`::view-transition` in `globals.css`). */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  )
}
