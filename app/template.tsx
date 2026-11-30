import { type ReactNode, ViewTransition } from 'react'

/** Mounted again on every navigation, so the page that leaves and the one that enters crossfade (`::view-transition` in `globals.css`). */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  )
}
