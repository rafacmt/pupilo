'use client'

import { type KeyboardEvent, useEffect, useState } from 'react'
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
    <section className={styles.card} data-docked={docked || undefined} aria-label={`Prova de ${pupilName}`} onKeyDown={keys}>
      {page && (
        <header className={styles.head}>
          <ol className={styles.steps} aria-label="Perguntas da prova">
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
                    aria-label={`Pergunta ${i + 1}${p?.verdict === 'right' ? ', certo' : p?.verdict ? ', errado' : ''}`}
                  >
                    <i />
                  </button>
                </li>
              )
            })}
          </ol>
          {page.examiner ? <ExaminerName name={page.examiner} tone={page.tone} suffix="pergunta" /> : <i className={styles.bone} aria-hidden="true" />}
          {result && (
            <button type="button" className={`quiet ${styles.back}`} onClick={() => go(pages.length)}>
              Resultado
            </button>
          )}
        </header>
      )}
      <p className={styles.hidden} aria-live="polite">
        {page ? `Pergunta ${showing + 1} de ${total}` : `Resultado: ${result?.results.filter(Boolean).length} de ${total}`}
      </p>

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
                { label: page.question ? 'Procurando no caderno' : 'Lendo a pergunta', state: 'active' },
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
              <b>
                {result.results.filter(Boolean).length} de {result.results.length}
              </b>
              {result.line && <p className="muted small">{result.line}</p>}
              <ol className={styles.marks} aria-label="Perguntas da prova">
                {pages.map((p, i) => (
                  <li key={p.question}>
                    <button
                      type="button"
                      data-state={p.verdict}
                      onClick={() => go(i)}
                      aria-label={`Pergunta ${i + 1}${p.verdict === 'right' ? ', certo' : ', errado'}`}
                    >
                      <i />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <button type="button" className={`quiet ${styles.all}`} aria-expanded={all} onClick={() => setAll(!all)}>
              Ver perguntas
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={all ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
              </svg>
            </button>
          </div>
          {result.said && <p className={styles.said}>{result.said}</p>}
          {doubts.length > 0 && (
            <ul className={styles.doubts} aria-label="Dúvidas desta prova">
              {doubts.map((question) => (
                <li key={question}>
                  <span>{question}</span>
                  <button type="button" className="quiet" onClick={() => onExplain(question)}>
                    Explicar
                  </button>
                </li>
              ))}
            </ul>
          )}
          {all && (
            <ol className={styles.list}>
              {pages.map((p, i) => (
                <li key={p.question}>
                  <button type="button" className={styles.row} onClick={() => go(i)}>
                    <span>{p.question}</span>
                    {p.verdict && <VerdictPill verdict={p.verdict} />}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  )
}
