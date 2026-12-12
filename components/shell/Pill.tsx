import type { CSSProperties, ReactNode } from 'react'
import styles from './Pill.module.css'

/**
 * A short label on one line, never a control: a score, a count, a state. Muted text on grey; `tone="ink"` gives it
 * the ink, for a line the user reads, such as what was noted. `dot` is a section colour token for an 8px dot before the text.
 */
export function Pill({ tone, dot, children }: { tone?: 'ink'; dot?: string; children: ReactNode }) {
  return (
    <span className={styles.pill} data-tone={tone}>
      {dot && <i style={{ '--dot': dot } as CSSProperties} aria-hidden="true" />}
      {children}
    </span>
  )
}
