import type { CSSProperties, ReactNode } from 'react'
import styles from './Pill.module.css'

/**
 * A short label on one line, never a control: a score, a count, a state. `tone="pupil"` puts it on the pupil's tint. The ink tone keeps the neutral fill.
 * `dot` is a section colour token for an 8px dot before the text.
 */
export function Pill({ tone, dot, children }: { tone?: 'pupil' | 'ink'; dot?: string; children: ReactNode }) {
  return (
    <span className={styles.pill} data-tone={tone}>
      {dot && <i style={{ '--dot': dot } as CSSProperties} aria-hidden="true" />}
      {children}
    </span>
  )
}
