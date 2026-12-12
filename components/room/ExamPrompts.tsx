'use client'

import type { RefObject } from 'react'
import { useText } from '../../lib/i18n'
import type { PupilRecord } from '../../lib/pupils'
import styles from './Room.module.css'

const TEXT = {
  pt: {
    nextExam: 'Próxima prova',
    newQuestions: (name: string) => `Os especialistas têm 6 perguntas novas para ${name}.`,
    notNow: 'Agora não',
    start: (round: number) => `Começar a rodada ${round}`,
    repeat: (round: number) => `Repetir a rodada ${round}`,
    repeatLine: 'As mesmas 6 perguntas. Não conta para o nível.',
    before: 'Antes de começar',
    predict: (name: string) => `Quantas das 6 perguntas você acha que ${name} vai acertar?`,
    of6: (n: number) => `${n} de 6`,
    skip: 'Pular',
  },
  en: {
    nextExam: 'Next exam',
    newQuestions: (name: string) => `The experts have 6 new questions for ${name}.`,
    notNow: 'Not now',
    start: (round: number) => `Start round ${round}`,
    repeat: (round: number) => `Repeat round ${round}`,
    repeatLine: "The same 6 questions. Doesn't count toward the level.",
    before: 'Before you start',
    predict: (name: string) => `How many of the 6 questions do you think ${name} will get right?`,
    of6: (n: number) => `${n} of 6`,
    skip: 'Skip',
  },
}

/** The cards before an exam starts: the choice of the next round or a repeat, then the user's guess of the score. */
export function ExamPrompts({
  pupil,
  save,
  examPrompt,
  doubtOpen,
  examRunning,
  choosing,
  setChoosing,
  starting,
  setStarting,
  testPupil,
}: {
  pupil: PupilRecord
  save: (next: PupilRecord) => void
  examPrompt: RefObject<HTMLElement | null>
  doubtOpen: boolean
  examRunning: boolean
  choosing: boolean
  setChoosing: (choosing: boolean) => void
  starting: Partial<PupilRecord> | null
  setStarting: (starting: Partial<PupilRecord> | null) => void
  testPupil: (next: PupilRecord, predicted?: number) => void
}) {
  const t = useText(TEXT)
  return (
    <>
      {!doubtOpen && (pupil.invited || choosing) && !examRunning && !starting && (
        <section ref={examPrompt} tabIndex={-1} className={`${styles.invite} ${styles.next}`} aria-label={t.nextExam}>
          <p>{t.newQuestions(pupil.name)}</p>
          <button
            type="button"
            className={styles.dismiss}
            aria-label={t.notNow}
            onClick={() => {
              setChoosing(false)
              save({ ...pupil, invited: false })
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <div className={styles.choices}>
            <button
              type="button"
              className="primary"
              onClick={() => {
                setChoosing(false)
                setStarting({
                  invited: false,
                  sealed: null,
                  previous: [...(pupil.previous ?? []), ...(pupil.sealed ? [pupil.sealed] : [])],
                  visited: [],
                  round: (pupil.round ?? 1) + 1,
                })
              }}
            >
              {t.start((pupil.round ?? 1) + 1)}
            </button>
            {pupil.sealed && (
              <span className={styles.repeat}>
                <button
                  type="button"
                  onClick={() => {
                    setChoosing(false)
                    setStarting({ invited: false })
                  }}
                >
                  {t.repeat(pupil.round ?? 1)}
                </button>
                <small className="muted">{t.repeatLine}</small>
              </span>
            )}
          </div>
        </section>
      )}
      {starting && !examRunning && (
        <section ref={examPrompt} tabIndex={-1} className={styles.predict} aria-labelledby="predict-title">
          <div>
            <p className="muted small">{t.before}</p>
            <p id="predict-title">{t.predict(pupil.name)}</p>
          </div>
          <div className={styles.actions}>
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className="quiet"
                aria-label={t.of6(n)}
                onClick={() => {
                  setStarting(null)
                  testPupil({ ...pupil, ...starting }, n)
                }}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setStarting(null)
                testPupil({ ...pupil, ...starting })
              }}
            >
              {t.skip}
            </button>
          </div>
        </section>
      )}
    </>
  )
}
