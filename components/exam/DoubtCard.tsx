import styles from './DoubtCard.module.css'
import { ExaminerName, type ExaminerTone } from './ExaminerName'

export type DoubtAction = { label: string; onSelect: () => void }

/**
 * A question the pupil failed, held above the composer until the user deals with it.
 *
 * `actions` are numbered from 1 in the order given; the number is only shown, so the caller binds the keys.
 * When `noted` is the number of a fact the user just taught, the footer says so and offers `onRetry`.
 */
export function DoubtCard({
  step,
  total,
  examiner,
  tone,
  question,
  intro,
  answer,
  used,
  actions,
  noted,
  onRetry,
  collapsed = false,
  onToggle,
  onClose,
}: {
  step: number
  total: number
  examiner: string
  tone: ExaminerTone
  question: string
  /** A line from the pupil above the question, such as that its doubts came back from an earlier exam. */
  intro?: string
  /** What the pupil answered in the exam. Leave out when it abstained. */
  answer?: string
  /** Which notebook facts the pupil used for its answer, or that it found none, in its own words. */
  used?: string
  actions: DoubtAction[]
  noted?: number
  onRetry?: () => void
  collapsed?: boolean
  onToggle: () => void
  onClose: () => void
}) {
  return (
    <section className={styles.card} aria-label={`Dúvida ${step} de ${total}`}>
      <header className={styles.head}>
        <span className={styles.count}>
          {step}/{total}
        </span>
        {collapsed ? <span className={styles.brief}>{question}</span> : <ExaminerName name={examiner} tone={tone} suffix="perguntou" />}
        <span className={styles.tools}>
          <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Abrir a dúvida' : 'Recolher a dúvida'}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={collapsed ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
            </svg>
          </button>
          <button type="button" onClick={onClose} aria-label="Fechar as dúvidas">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </span>
      </header>

      {!collapsed && (
        <>
          <div className={styles.body}>
            {intro && <p className={styles.intro}>{intro}</p>}
            <h3>{question}</h3>
            <p>{answer ? `Eu disse: “${answer}”` : (used ?? 'Eu não soube responder.')}</p>
            {answer && used && <p className={styles.used}>{used}</p>}
          </div>

          <footer className={styles.foot} aria-live="polite">
            {noted !== undefined ? (
              <div className={styles.noted}>
                <span>Anotado · fato {noted}</span>
                {onRetry && (
                  <button type="button" className="primary" onClick={onRetry}>
                    Perguntar de novo
                  </button>
                )}
              </div>
            ) : (
              <ol className={styles.actions}>
                {actions.map((action, i) => (
                  <li key={action.label}>
                    <button type="button" onClick={action.onSelect}>
                      <span>{action.label}</span>
                      <kbd>{i + 1}</kbd>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </footer>
        </>
      )}
    </section>
  )
}
