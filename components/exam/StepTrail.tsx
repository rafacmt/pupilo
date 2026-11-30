import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon'
import styles from './StepTrail.module.css'

/** `aside` follows the label on the same line, for a part that changes while the step runs. */
export type Step = { label: string; aside?: ReactNode; state: 'done' | 'active' | 'pending' }

/**
 * What the pupil is doing while it thinks, one step per line.
 * When `collapsed`, it shows only `summary` (for example "4 passos · 6 s") as a button that calls `onToggle`.
 */
export function StepTrail({
  steps,
  collapsed = false,
  expanded,
  summary,
  onToggle,
}: {
  steps: Step[]
  collapsed?: boolean
  /** Whether the full trail the summary controls is open. Only read when `collapsed`. */
  expanded?: boolean
  summary?: string
  onToggle?: () => void
}) {
  if (collapsed)
    return (
      <button type="button" className={`tint ${styles.summary}`} onClick={onToggle} aria-expanded={expanded ?? false}>
        {summary}
        <Icon name="keyboard_arrow_down" />
      </button>
    )

  return (
    <ol className={styles.trail} aria-live="polite">
      {steps.map((step) => (
        <li key={step.label} data-state={step.state} aria-current={step.state === 'active' ? 'step' : undefined}>
          <span className={styles.mark} aria-hidden="true">
            {step.state === 'done' && <Icon name="check" />}
          </span>
          {step.aside ? (
            <span>
              {step.label} {step.aside}
            </span>
          ) : (
            step.label
          )}
        </li>
      ))}
    </ol>
  )
}
