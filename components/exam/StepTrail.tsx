import styles from './StepTrail.module.css'

export type Step = { label: string; state: 'done' | 'active' | 'pending' }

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
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    )

  return (
    <ol className={styles.trail} aria-live="polite">
      {steps.map((step) => (
        <li key={step.label} data-state={step.state} aria-current={step.state === 'active' ? 'step' : undefined}>
          <span className={styles.mark} aria-hidden="true">
            {step.state === 'done' && (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
          </span>
          {step.label}
        </li>
      ))}
    </ol>
  )
}
