'use client'

import { useText } from '../../lib/i18n'
import { PupilBook } from '../stationery/Stationery'
import styles from './HowItWorks.module.css'

const TEXT = {
  pt: {
    label: 'Como funciona',
    steps: [
      {
        title: 'Você ensina',
        text: 'Explique o assunto com as suas palavras. O pupilo anota cada fato num caderno, e esse caderno é tudo o que ele sabe. Ele não corrige você: se você ensinar algo errado, ele anota do mesmo jeito.',
      },
      { title: 'Os especialistas testam', text: 'Três especialistas fazem perguntas sobre o assunto. O pupilo responde só com o que está no caderno.' },
      {
        title: 'As dúvidas voltam',
        text: 'O que ele não soube responder volta para você como dúvida. São as perguntas que o caderno não respondeu. Um fato errado que nenhuma pergunta tocou continua no caderno, do jeito que você ensinou.',
      },
    ],
  },
  en: {
    label: 'How it works',
    steps: [
      {
        title: 'You teach',
        text: "Explain the topic in your own words. The pupil writes each fact in a notebook, and that notebook is all it knows. It doesn't correct you: if you teach something wrong, it writes it down just the same.",
      },
      { title: 'The experts test', text: 'Three experts ask questions about the topic. The pupil answers only with what is in the notebook.' },
      {
        title: 'The questions come back',
        text: "What it couldn't answer comes back to you as a question. These are the questions the notebook didn't answer. A wrong fact that no question touched stays in the notebook, the way you taught it.",
      },
    ],
  },
}

/** The three steps of the product, beside a pupil drawn as a notebook. Used on its own page. */
export function HowItWorks() {
  const t = useText(TEXT)
  return (
    <section className={styles.how} aria-label={t.label}>
      <div className={styles.pupil} data-pupil="orange">
        <PupilBook />
      </div>
      <ol className={styles.steps}>
        {t.steps.map((step, i) => (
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
