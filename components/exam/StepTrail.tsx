import styles from './StepTrail.module.css'

export type Step = { label: string; state: 'done' | 'active' | 'pending' }

/** What the pupil is doing while it thinks, one step per line. */
export function StepTrail({ steps }: { steps: Step[] }) {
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
