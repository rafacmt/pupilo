import { Icon } from '../icon/Icon'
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
  answer,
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
  /** What the pupil answered in the exam. Leave out when it abstained. */
  answer?: string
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
          {step} de {total}
        </span>
        {collapsed ? (
          <button type="button" className={styles.brief} data-tip={question} data-tip-place="below start" onClick={onToggle}>
            <span>{question}</span>
          </button>
        ) : (
          <ExaminerName name={examiner} tone={tone} suffix="perguntou" />
        )}
        <span className={styles.tools}>
          <button
            type="button"
            className={`tint ${styles.tool}`}
            data-tip={collapsed ? 'Abrir' : 'Recolher'}
            data-tip-place="below end"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Abrir a dúvida' : 'Recolher a dúvida'}
          >
            <Icon name={collapsed ? 'keyboard_arrow_up' : 'keyboard_arrow_down'} />
          </button>
          <button type="button" className={`tint ${styles.tool}`} data-tip="Fechar" data-tip-place="below end" onClick={onClose} aria-label="Fechar as dúvidas">
            <Icon name="close" />
          </button>
        </span>
      </header>

      {!collapsed && (
        <>
          <div className={styles.body}>
            <h3>{question}</h3>
            <p>{answer ? `Eu disse: “${answer}”` : 'Eu não soube responder.'}</p>
          </div>

          <footer className={styles.foot} aria-live="polite">
            {noted !== undefined ? (
              <div className={styles.noted}>
                <span>Anotado · fato {noted}</span>
                {onRetry && (
                  <button type="button" className="primary" onClick={onRetry}>
                    Tentar de Novo
                  </button>
                )}
              </div>
            ) : (
              <ol className={styles.actions}>
                {actions.map((action, i) => (
                  <li key={action.label}>
                    <button type="button" className={`tint ${styles.action}`} onClick={action.onSelect}>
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
