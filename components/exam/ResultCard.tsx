import { Stationery } from '../stationery/Stationery'
import styles from './ResultCard.module.css'

function Questions({ title, questions, onFindSource }: { title: string; questions: string[]; onFindSource?: (question: string) => void }) {
  if (questions.length === 0) return null
  return (
    <section className={styles.list}>
      <h3>{title}</h3>
      <ul>
        {questions.map((question) => (
          <li key={question}>
            {onFindSource && <Stationery name="cards" size={36} className={styles.figure} />}
            <span>{question}</span>
            {onFindSource && (
              <button type="button" className="quiet" onClick={() => onFindSource(question)}>
                Procurar uma fonte
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * The end of an exam in the conversation: the score, one mark per question, and three lists of questions.
 * `rejected` holds the questions the pupil answered from its notebook without the answer being accepted;
 * `unknown` the ones it had nothing to answer with. It shows questions only, never an answer.
 * `onFindSource` receives the question the user wants a source for.
 */
export function ResultCard({
  pupilName,
  results,
  known,
  rejected = [],
  unknown,
  onFindSource,
}: {
  pupilName: string
  /** One entry per question, in order: whether the pupil got it right. */
  results: boolean[]
  known: string[]
  rejected?: string[]
  unknown: string[]
  onFindSource: (question: string) => void
}) {
  const score = results.filter(Boolean).length

  return (
    <article className={styles.card} aria-label={`Resultado da prova de ${pupilName}`}>
      <header className={styles.head}>
        <Stationery name="stamp" className={styles.stamp} />
        <div>
          <span className={styles.score}>
            {score} de {results.length}
          </span>
          <span className={styles.marks} aria-hidden="true">
            {results.map((right, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed positions, one per question
              <i key={i} data-right={right || undefined} />
            ))}
          </span>
        </div>
      </header>

      <Questions title={`O que ${pupilName} já sabe`} questions={known} />
      <Questions title={`O que ${pupilName} respondeu e não foi aceito`} questions={rejected} onFindSource={onFindSource} />
      <Questions title={`O que ${pupilName} ainda não sabia que existia`} questions={unknown} onFindSource={onFindSource} />
    </article>
  )
}
