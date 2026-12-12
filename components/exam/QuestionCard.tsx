'use client'

import { useText } from '../../lib/i18n'
import { ExaminerName, type ExaminerTone } from './ExaminerName'
import styles from './QuestionCard.module.css'

/** One notebook fact offered as an alternative. `fact` is its number in the notebook. */
export type Alternative = { fact: number; text: string }
export type Verdict = 'right' | 'wrong' | 'learned' | 'none'

const TEXT = {
  pt: {
    verdicts: { right: 'Certo', wrong: 'Errado', learned: 'Aprendeu depois', none: 'Sem nota' } as Record<Verdict, string>,
    unknown: 'Não sei',
    marked: ' (marcada)',
    nothing: 'Não achei nada no meu caderno sobre isso.',
    question: (step: number, total: number) => `Pergunta ${step} de ${total}`,
    asks: 'pergunta',
  },
  en: {
    verdicts: { right: 'Right', wrong: 'Wrong', learned: 'Learned later', none: 'Not graded' },
    unknown: "I don't know",
    marked: ' (checked)',
    nothing: "I didn't find anything in my notebook about this.",
    question: (step: number, total: number) => `Question ${step} of ${total}`,
    asks: 'asks',
  },
}

/**
 * What an exam question shows under its header: the question, the facts offered with the ones the pupil checked,
 * its answer and the verdict. The alternatives are facts from the user's own notebook, never answers written by the
 * app. "Não sei" is always the last row, at index `alternatives.length`. `scanning` is the index the pupil is
 * looking at, `marked` the indexes it chose. With no alternatives, it says the notebook has nothing on the question.
 */
export function QuestionBody({
  question,
  alternatives,
  scanning,
  marked = [],
  answer,
  verdict,
}: {
  question: string
  alternatives: Alternative[]
  scanning?: number
  marked?: number[]
  answer?: string
  verdict?: Verdict
}) {
  const t = useText(TEXT)
  const rows = [...alternatives.map((a) => ({ key: a.fact, text: a.text, number: a.fact as number | null })), { key: 0, text: t.unknown, number: null }]
  return (
    <>
      <h3 className={styles.question}>{question}</h3>

      {alternatives.length > 0 ? (
        <ol className={styles.rows}>
          {rows.map((row, i) => (
            <li
              key={row.key}
              data-scanning={scanning === i || undefined}
              data-marked={marked.includes(i) || undefined}
              data-unknown={row.number === null || undefined}
            >
              <span className={styles.box} aria-hidden="true">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className={styles.text}>
                {row.text}
                {marked.includes(i) && <span className="visually-hidden">{t.marked}</span>}
              </span>
              {row.number !== null && <span className={styles.number}>{row.number}</span>}
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.nothing}>{t.nothing}</p>
      )}

      {(answer || verdict) && (
        <footer className={styles.foot} aria-live="polite">
          <span>{answer}</span>
          {verdict && <VerdictPill verdict={verdict} />}
        </footer>
      )}
    </>
  )
}

/** The exam's verdict on one answer, always in words: "Certo" in the pupil's colour, "Errado" in a dashed outline. */
export function VerdictPill({ verdict }: { verdict: Verdict }) {
  const t = useText(TEXT)
  return (
    <span className={styles.verdict} data-verdict={verdict}>
      {t.verdicts[verdict]}
    </span>
  )
}

/** One exam question as a message on its own, for a question asked outside an exam: a visit or a doubt asked again. */
export function QuestionCard({
  step,
  total,
  examiner,
  tone,
  ...body
}: {
  step: number
  total: number
  examiner: string
  tone: ExaminerTone
  question: string
  alternatives: Alternative[]
  scanning?: number
  marked?: number[]
  answer?: string
  verdict?: Verdict
}) {
  const t = useText(TEXT)
  return (
    <article className={styles.card} aria-label={t.question(step, total)}>
      <header className={styles.head}>
        <span className={styles.count}>
          {step}/{total}
        </span>
        <ExaminerName name={examiner} tone={tone} suffix={t.asks} />
      </header>
      <QuestionBody {...body} />
    </article>
  )
}
