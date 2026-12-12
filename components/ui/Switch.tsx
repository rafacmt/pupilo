import type { ReactNode } from 'react'
import styles from './Switch.module.css'

/**
 * A setting turned on or off at once: the whole row is the switch, its text on the left and the track on the right.
 * Use it for a yes-or-no setting that takes effect at once; use Segmented for a choice among a few named values.
 * Accessibility: APG "Switch" on a native button with `role="switch"` and `aria-checked` (4.1.2); its text is the accessible name; focus ring by outline (2.4.7).
 *
 * `children` is the row's text, title and line, already translated by the caller.
 */
export function Switch({ on, onToggle, children }: { on: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={styles.row} onClick={onToggle}>
      <span className={styles.text}>{children}</span>
      <span className={styles.track} aria-hidden="true" />
    </button>
  )
}
