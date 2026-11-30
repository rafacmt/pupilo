import { PupilBook } from '../stationery/Stationery'
import styles from './HowItWorks.module.css'

const STEPS = [
  {
    title: 'Você ensina',
    text: 'Explique o assunto com as suas palavras. O pupilo anota cada fato num caderno, e esse caderno é tudo o que ele sabe. Ele não corrige você: se você ensinar algo errado, ele anota do mesmo jeito.',
  },
  { title: 'Os especialistas testam', text: 'Três especialistas fazem perguntas sobre o assunto. O pupilo responde só com o que está no caderno.' },
  {
    title: 'As dúvidas voltam',
    text: 'O que ele não soube responder volta para você como dúvida. São as perguntas que o caderno não respondeu. Um fato errado que nenhuma pergunta tocou continua no caderno, do jeito que você ensinou.',
  },
]

/** The three steps of the product, beside a pupil drawn as a notebook. Used on its own page. */
export function HowItWorks() {
  return (
    <section className={styles.how} aria-label="Como funciona">
      <div className={styles.pupil} data-pupil="orange">
        <PupilBook />
      </div>
      <ol className={styles.steps}>
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <span className={styles.number} aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3>{step.title}</h3>
              <p className="muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
