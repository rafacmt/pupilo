'use client'

import { useEffect, useRef, useState } from 'react'
import { post, stream } from '../../lib/api'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import styles from './ExamStage.module.css'

type Graded = { examiner: string; question: string; answer: string; right: boolean }
export type ExamOutcome = { sealed: string; score: number; failed: string[]; doubts: string[] }

const PASS = 5

/** The exam on a dark stage: each answer is shown with right or wrong, never the correct answer. */
export function ExamStage({ pupil, finish, cancel }: { pupil: PupilRecord; finish: (outcome: ExamOutcome) => void; cancel: () => void }) {
  const character = useRef<PupilHandle>(null)
  const [graded, setGraded] = useState<{ sealed: string; results: Graded[]; doubts: string[] } | 'error' | null>(null)
  const [at, setAt] = useState(-1)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    character.current?.play(['exam.started'])
    ;(async () => {
      const sealed = pupil.sealed ?? (await post<{ sealed: string }>('answer-key', { topic: pupil.topic })).sealed
      const results = await Promise.all([0, 1, 2, 3, 4, 5].map((index) => stream<Graded>('exam', { sealed, notebook: pupil.notebook, index }, () => {})))
      const doubts = results.filter((r) => !r.right).map((r) => `${r.examiner} me perguntou: "${r.question}" Eu não soube responder. Me explica?`)
      setGraded({ sealed, results, doubts })
    })().catch(() => setGraded('error'))
  }, [pupil])

  const results = graded && graded !== 'error' ? graded.results : []
  const score = results.filter((r) => r.right).length
  const done = at === results.length && results.length > 0
  const current = results[at]

  function next() {
    const step = at + 1
    setAt(step)
    if (step < results.length) character.current?.play([results[step].right ? 'exam.answer.right' : 'exam.answer.wrong'])
    else character.current?.play([score >= PASS ? 'exam.passed' : 'exam.failed'])
  }

  const sections = done ? { ...sectionsOf(pupil), exam: score, doubts: results.length - score } : sectionsOf(pupil)

  return (
    <div className={`stage ${styles.stage}`} role="dialog" aria-modal="true" aria-label={`Prova de ${pupil.name}`}>
      <div className={styles.dots} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: six fixed positions
          <i key={i} data-state={i < at || done ? (results[i]?.right ? 'right' : 'wrong') : i === at ? 'now' : undefined} />
        ))}
      </div>

      <div className={styles.asked} aria-live="polite">
        {graded === null && <h1>Os avaliadores estão corrigindo…</h1>}
        {graded === 'error' && <h1>Os avaliadores se atrasaram. Tente de novo daqui a pouco.</h1>}
        {graded && graded !== 'error' && at === -1 && <h1>{pupil.name} terminou a prova.</h1>}
        {current && (
          <>
            <span className="muted small">{current.examiner} pergunta</span>
            <h1>{current.question}</h1>
          </>
        )}
        {done && (
          <>
            <span className="muted small">{pupil.name} fez a prova</span>
            <span className={styles.score}>{score} de 6</span>
          </>
        )}
      </div>

      <Pupil ref={character} color={coverColor(pupil.color)} sections={sections} className={styles.view} />

      <div className={styles.answer} aria-live="polite">
        {current && (
          <>
            <p>{current.answer}</p>
            <span className={styles.verdict} data-state={current.right ? 'right' : 'wrong'}>
              {current.right ? 'Certo' : 'Errado'}
            </span>
          </>
        )}
        {done && (
          <p>{score === 6 ? 'Ele respondeu tudo o que perguntaram.' : `Ele voltou com ${6 - score} ${6 - score === 1 ? 'dúvida' : 'dúvidas'} para você.`}</p>
        )}
      </div>

      {graded === 'error' && (
        <button type="button" className="primary" onClick={cancel}>
          Voltar para a aula
        </button>
      )}
      {graded && graded !== 'error' && !done && (
        <button type="button" className="primary" onClick={next}>
          {at === -1 ? 'Ver as respostas' : at === results.length - 1 ? 'Ver a nota' : 'Próxima'}
        </button>
      )}
      {done && graded && graded !== 'error' && (
        <button
          type="button"
          className="primary"
          onClick={() => finish({ sealed: graded.sealed, score, failed: results.filter((r) => !r.right).map((r) => r.question), doubts: graded.doubts })}
        >
          Voltar para a aula
        </button>
      )}
    </div>
  )
}
