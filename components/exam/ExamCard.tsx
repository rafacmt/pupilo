'use client'

import { type KeyboardEvent, useEffect, useState } from 'react'
import { useText } from '../../lib/i18n'
import { Icon } from '../icons'
import { Stationery } from '../stationery/Stationery'
import styles from './ExamCard.module.css'
import { ExaminerName, type ExaminerTone } from './ExaminerName'
import { type Alternative, QuestionBody, type Verdict, VerdictPill } from './QuestionCard'
import { StepTrail } from './StepTrail'

/** One question of the exam. `working` holds the pupil's finished steps while it has not answered yet. */
export type ExamPage = {
  examiner: string
  tone: ExaminerTone
  question: string
  alternatives: Alternative[]
  marked?: number[]
  answer?: string
  verdict?: Verdict
  scanning?: number
  working?: string[]
}

const TEXT = {
  pt: {
    exam: (name: string) => `Prova de ${name}`,
    questions: 'Perguntas da prova',
    mark: (i: number, verdict?: Verdict) => `Pergunta ${i}${verdict === 'right' ? ', certo' : verdict ? ', errado' : ''}`,
    asks: 'pergunta',
    result: 'Resultado',
    showing: (i: number, total: number) => `Pergunta ${i} de ${total}`,
    resultOf: (score: number, total: number) => `Resultado: ${score} de ${total}`,
    searching: 'Procurando no caderno',
    reading: 'Lendo a pergunta',
    score: (score: number, total: number) => `${score} de ${total}`,
    all: 'Ver perguntas',
    doubts: 'Dúvidas desta prova',
    explain: 'Explicar',
  },
  en: {
    exam: (name: string) => `${name}'s exam`,
    questions: 'Exam questions',
    mark: (i: number, verdict?: Verdict) => `Question ${i}${verdict === 'right' ? ', right' : verdict ? ', wrong' : ''}`,
    asks: 'asks',
    result: 'Result',
    showing: (i: number, total: number) => `Question ${i} of ${total}`,
    resultOf: (score: number, total: number) => `Result: ${score} of ${total}`,
    searching: 'Looking in the notebook',
    reading: 'Reading the question',
    score: (score: number, total: number) => `${score} of ${total}`,
    all: 'See questions',
    doubts: 'Questions from this exam',
    explain: 'Explain',
  },
}

/** The end of the exam: one entry per question, the muted line under the score and the pupil's closing words. */
export type ExamResult = { results: boolean[]; line?: string; said?: string }

/**
 * A whole exam as one card in the conversation: a row of step marks, one question at a time, and the result as the
 * last page. It follows the question being asked; the step marks or the arrow keys show an earlier one, which
 * changes nothing, and the result shows as soon as the exam ends: one compact summary, the star, the score, one muted
 * line and a small mark per question, each opening it, with "Resultado" leading back. `doubts` are the questions of this exam still open, each with a way to explain it.
 */
export function ExamCard({
  pupilName,
  total,
  pages,
  result,
  doubts = [],
  docked = false,
  onExplain,
}: {
  pupilName: string
  total: number
  pages: ExamPage[]
  result?: ExamResult
  doubts?: string[]
  /** While the exam runs the card takes the conversation's place, fills it and scrolls inside. */
  docked?: boolean
  onExplain: (question: string) => void
}) {
  const t = useText(TEXT)
  const last = result ? pages.length : pages.length - 1
  const [at, setAt] = useState<number | null>(null)
  const [all, setAll] = useState(false)
  const ended = Boolean(result)
  useEffect(() => {
    if (ended) setAt(null)
  }, [ended])
  const showing = at === null ? last : Math.min(at, last)
  const go = (i: number) => setAt(Math.max(0, i) >= last ? null : Math.max(0, i))
  const page = showing < pages.length ? pages[showing] : null
  const keys = (event: KeyboardEvent) => {
    const to = { ArrowRight: showing + 1, ArrowLeft: showing - 1 }[event.key]
    if (to === undefined || to < 0 || to > last) return
    event.preventDefault()
    go(to)
  }

  return (
    <section className={styles.card} data-docked={docked || undefined} aria-label={t.exam(pupilName)} onKeyDown={keys}>
      {page && (
        <header className={styles.head}>
          <ol className={styles.steps} aria-label={t.questions}>
            {Array.from({ length: total }, (_, i) => {
              const p = pages[i]
              const state = p?.verdict ?? (p ? 'current' : 'waiting')
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: one mark per question, in a fixed order
                <li key={i}>
                  <button
                    type="button"
                    disabled={!p}
                    onClick={() => go(i)}
                    data-state={state}
                    aria-current={showing === i ? 'step' : undefined}
                    aria-label={t.mark(i + 1, p?.verdict)}
                  >
                    <i aria-hidden="true">{i + 1}</i>
                  </button>
                </li>
              )
            })}
          </ol>
          {result && (
            <button type="button" className={`quiet ${styles.back}`} onClick={() => go(pages.length)}>
              {t.result}
            </button>
          )}
          <div className={styles.who}>
            {page.examiner ? <ExaminerName name={page.examiner} tone={page.tone} suffix={t.asks} /> : <i className={styles.bone} aria-hidden="true" />}
          </div>
        </header>
      )}
      <p className={styles.hidden} aria-live="polite">
        {page?.question ? t.showing(showing + 1, total) : result ? t.resultOf(result.results.filter(Boolean).length, total) : ''}
      </p>

      {/* Each page, and the result, comes in with a short fade when it is shown. */}
      <div key={page ? showing : 'result'} className={styles.enter}>
        {page &&
          (page.working ? (
            <div className={styles.working}>
              {page.question ? (
                <h3>{page.question}</h3>
              ) : (
                <div className={styles.bones} aria-hidden="true">
                  <i className={styles.bone} />
                  <i className={styles.bone} />
                </div>
              )}
              <StepTrail
                steps={[
                  ...page.working.map((label) => ({ label, state: 'done' as const })),
                  { label: page.question ? t.searching : t.reading, state: 'active' },
                ]}
              />
            </div>
          ) : (
            <QuestionBody
              question={page.question}
              alternatives={page.alternatives}
              scanning={page.scanning}
              marked={page.marked}
              answer={page.answer}
              verdict={page.verdict}
            />
          ))}

        {!page && result && (
          <div className={styles.result}>
            <div className={styles.summary}>
              <Stationery name="star" size={40} className={styles.stamp} />
              <div className={styles.sum}>
                <b>{t.score(result.results.filter(Boolean).length, result.results.length)}</b>
                {result.line && <p className="muted small">{result.line}</p>}
                <ol className={styles.marks} aria-label={t.questions}>
                  {pages.map((p, i) => (
                    <li key={p.question}>
                      <button type="button" data-state={p.verdict} onClick={() => go(i)} aria-label={t.mark(i + 1, p.verdict ?? 'wrong')}>
                        <i />
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
              <button type="button" className={`quiet ${styles.all}`} aria-expanded={all} onClick={() => setAll(!all)}>
                {t.all}
                <Icon name={all ? 'chevronUp' : 'chevronDown'} />
              </button>
            </div>
            {result.said && <p className={styles.said}>{result.said}</p>}
            {doubts.length > 0 && (
              <ul className={styles.doubts} aria-label={t.doubts}>
                {doubts.map((question) => (
                  <li key={question}>
                    <span>{question}</span>
                    <button type="button" className={styles.explain} onClick={() => onExplain(question)}>
                      {t.explain}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className={styles.reveal} data-open={all || undefined}>
              <div>
                <ol className={styles.list} inert={!all}>
                  {pages.map((p, i) => (
                    <li key={p.question}>
                      <button type="button" className={styles.row} onClick={() => go(i)}>
                        <span>{p.question}</span>
                        {p.verdict && <VerdictPill verdict={p.verdict} />}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
