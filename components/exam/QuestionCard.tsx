import { ExaminerName, type ExaminerTone } from './ExaminerName'
import styles from './QuestionCard.module.css'

/** One notebook fact offered as an alternative. `fact` is its number in the notebook. */
export type Alternative = { fact: number; text: string }
export type Verdict = 'right' | 'wrong' | 'learned' | 'none'

const VERDICTS: Record<Verdict, string> = { right: 'Certo', wrong: 'Errado', learned: 'Aprendeu Depois', none: 'Sem Nota' }

/**
 * An exam question as a message in the conversation. The user watches; nothing in it is pressable.
 *
 * The alternatives are facts from the user's own notebook, never answers written by the app. "Não sei" is always
 * the last row, at index `alternatives.length`. `scanning` is the index the pupil is looking at, `marked` the
 * indexes it chose. With no alternatives, the card says the notebook has nothing on the question.
 */
export function QuestionCard({
  step,
  total,
  examiner,
  tone,
  question,
  alternatives,
  scanning,
  marked = [],
  answer,
  verdict,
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
  const rows = [...alternatives.map((a) => ({ key: a.fact, text: a.text, number: a.fact as number | null })), { key: 0, text: 'Não sei', number: null }]

  return (
    <article className={styles.card} aria-label={`Pergunta ${step} de ${total}`}>
      <header className={styles.head}>
        <span className={styles.count}>
          {step} de {total}
        </span>
        <ExaminerName name={examiner} tone={tone} suffix="pergunta" />
      </header>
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
                {marked.includes(i) && <span className={styles.hidden}> (marcada)</span>}
              </span>
              {row.number !== null && <span className={styles.number}>{row.number}</span>}
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.nothing}>Não achei nada no meu caderno sobre isso.</p>
      )}

      {(answer || verdict) && (
        <footer className={styles.foot} aria-live="polite">
          <span>{answer}</span>
          {verdict && (
            <span className={styles.verdict} data-verdict={verdict}>
              {VERDICTS[verdict]}
            </span>
          )}
        </footer>
      )}
    </article>
  )
}
