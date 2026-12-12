'use client'

import { useCallback, useEffect } from 'react'
import { useText } from '../../lib/i18n'
import { Icon } from '../icons'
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
  // While the card is open its numbers pick an action from anywhere on the page, the message field included while it
  // is empty; once the field has text, or a dialog is open, a digit is typed as usual.
  useEffect(() => {
    if (collapsed || noted !== undefined) return
    const pick = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      const field = event.target as HTMLElement
      if (field.isContentEditable || ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && field.value)) return
      if (document.querySelector('dialog[open]')) return
      const action = actions[Number(event.key) - 1]
      if (!action) return
      event.preventDefault()
      action.onSelect()
    }
    addEventListener('keydown', pick)
    return () => removeEventListener('keydown', pick)
  }, [collapsed, noted, actions])
  return (
    <section className={styles.card} aria-label={t.label(step, total)}>
      <header className={styles.head}>
        <span className={styles.count}>
          {step}/{total}
        </span>
        {collapsed ? <span className={styles.brief}>{question}</span> : <ExaminerName name={examiner} tone={tone} suffix={t.asked} />}
        <span className={styles.tools}>
          <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? t.open : t.fold}>
            <Icon name={collapsed ? 'chevronUp' : 'chevronDown'} />
          </button>
          <button type="button" onClick={onClose} aria-label={t.close}>
            <Icon name="close" />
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

          <footer className={styles.foot} aria-live="polite">
            {noted !== undefined ? (
              <div className={styles.noted}>
                <span>{t.noted(noted)}</span>
                {onRetry && (
                  <button type="button" className="primary" onClick={onRetry}>
                    {t.again}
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
        </div>
      </div>
    </section>
  )
}
