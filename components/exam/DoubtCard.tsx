'use client'

import { useCallback } from 'react'
import { useText } from '../../lib/i18n'
import { Button } from '../ui/Button'
import styles from './DoubtCard.module.css'
import { ExaminerName, type ExaminerTone } from './ExaminerName'

export type DoubtAction = { label: string; onSelect: () => void }

const TEXT = {
  pt: {
    label: (step: number, total: number) => `Dúvida ${step} de ${total}`,
    asked: 'perguntou',
    open: 'Abrir a dúvida',
    fold: 'Recolher a dúvida',
    close: 'Fechar as dúvidas',
    said: (answer: string) => `Eu disse: “${answer}”`,
    unanswered: 'Eu não soube responder.',
    noted: (n: number) => `Anotado · fato ${n}`,
    again: 'Perguntar de novo',
  },
  en: {
    label: (step: number, total: number) => `Question ${step} of ${total}`,
    asked: 'asked',
    open: 'Open the question',
    fold: 'Fold the question',
    close: 'Close the questions',
    said: (answer: string) => `I said: “${answer}”`,
    unanswered: "I couldn't answer.",
    noted: (n: number) => `Noted · fact ${n}`,
    again: 'Ask again',
  },
}

/**
 * A question the pupil failed, held above the composer until the user deals with it.
 *
 * `actions` are numbered from 1 in the order given; their shortcuts work while a control inside the card has focus.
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
  const t = useText(TEXT)
  const top = useCallback((body: HTMLDivElement | null) => body?.scrollTo(0, 0), [])
  return (
    <section
      className={styles.card}
      aria-label={t.label(step, total)}
      onKeyDown={(event) => {
        if (collapsed || noted !== undefined || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        const action = actions[Number(event.key) - 1]
        if (action) {
          event.preventDefault()
          action.onSelect()
        }
      }}
    >
      <header className={styles.head}>
        <span className={styles.count}>
          {step}/{total}
        </span>
        {collapsed ? <span className={styles.brief}>{question}</span> : <ExaminerName name={examiner} tone={tone} suffix={t.asked} />}
        <span className={styles.tools}>
          <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? t.open : t.fold}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={collapsed ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
            </svg>
          </button>
          <button type="button" onClick={onClose} aria-label={t.close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </span>
      </header>

      <div className={styles.fold} data-open={!collapsed || noted !== undefined || undefined} inert={collapsed && noted === undefined}>
        <div className={styles.inner}>
          {(!collapsed || noted === undefined) && (
            <div className={styles.body} ref={top} key={question}>
              {intro && <p className={styles.intro}>{intro}</p>}
              <h3>{question}</h3>
              <p>{answer ? t.said(answer) : (used ?? t.unanswered)}</p>
              {answer && used && <p className={styles.used}>{used}</p>}
            </div>
          )}

          <footer className={styles.foot}>
            {noted !== undefined ? (
              <div className={styles.noted}>
                <span>{t.noted(noted)}</span>
                {onRetry && (
                  <Button variant="primary" onClick={onRetry}>
                    {t.again}
                  </Button>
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
        </div>
      </div>
    </section>
  )
}
