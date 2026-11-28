import styles from './ResultCard.module.css'

/**
 * The end of an exam in the conversation: the score, one mark per question, and two lists of questions.
 * It shows questions only, never an answer. `onFindSource` receives the question the user wants a source for.
 */
export function ResultCard({
  pupilName,
  results,
  known,
  unknown,
  onFindSource,
}: {
  pupilName: string
  /** One entry per question, in order: whether the pupil got it right. */
  results: boolean[]
  known: string[]
  unknown: string[]
  onFindSource: (question: string) => void
}) {
  const score = results.filter(Boolean).length

  return (
    <article className={styles.card} aria-label={`Resultado da prova de ${pupilName}`}>
      <header className={styles.head}>
        <span className={styles.score}>
          {score} de {results.length}
        </span>
        <span className={styles.marks} aria-hidden="true">
          {results.map((right, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed positions, one per question
            <i key={i} data-right={right || undefined} />
          ))}
        </span>
      </header>

      {known.length > 0 && (
        <section className={styles.list}>
          <h3>O que {pupilName} já sabe</h3>
          <ul>
            {known.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </section>
      )}

      {unknown.length > 0 && (
        <section className={styles.list}>
          <h3>O que {pupilName} ainda não sabia que existia</h3>
          <ul>
            {unknown.map((question) => (
              <li key={question}>
                <span>{question}</span>
                <button type="button" className="quiet" onClick={() => onFindSource(question)}>
                  Procurar uma fonte
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
