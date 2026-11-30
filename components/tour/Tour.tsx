'use client'

import { useRouter } from 'next/navigation'
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PupilEvent } from '../../lib/core/events'
import { useLocale } from '../../lib/i18n'
import { reducedMotion } from '../../lib/preferences'
import { DoubtCard } from '../exam/DoubtCard'
import { QuestionCard } from '../exam/QuestionCard'
import { Icon } from '../icons'
import { DrawnPupil, type PupilHandle } from '../pupil/Drawn'
import { Pill } from '../shell/Pill'
import { PupilFront, Stationery } from '../stationery/Stationery'
import { pupilLines, TOUR } from './script'
import styles from './Tour.module.css'

const SEEN_KEY = 'pupilo.tour'

/** How long each scene plays, in milliseconds, and when the pupil reacts in it. */
const SCENES: { length: number; cues: [number, PupilEvent][] }[] = [
  { length: 6500, cues: [[4300, 'turn.waiting']] },
  { length: 7000, cues: [[700, 'fact.added']] },
  {
    length: 8500,
    cues: [
      [500, 'question.asked'],
      [3500, 'turn.reasoning'],
      [4300, 'guess.proposed'],
    ],
  },
  {
    length: 8500,
    cues: [
      [200, 'exam.started'],
      [3600, 'exam.answer.right'],
    ],
  },
  {
    length: 9500,
    cues: [
      [700, 'question.unknown'],
      [5800, 'fact.added'],
    ],
  },
]
const TICK = 50
const LAST = SCENES.length - 1

const typed = (text: string, t: number, from: number, to: number) => text.slice(0, Math.round(text.length * Math.min(1, Math.max(0, (t - from) / (to - from)))))

/** What the notebook holds at a moment of the demo. */
function notebookAt(step: number, t: number) {
  const facts = step === 0 ? 0 : step === 1 ? (t >= 1200 ? 2 : t >= 800 ? 1 : 0) : step === 4 && t >= 5900 ? 3 : 2
  const guess = step > 2 || (step === 2 && t >= 4500)
  const exam = step === 4 || (step === 3 && t >= 5200) ? 4 : null
  const doubts = step === 4 && t < 5900 ? 1 : 0
  return { facts, guess, exam, doubts }
}

/**
 * The demo shown before the shelf: five scenes of a scripted lesson, built from the app's own pieces, with no route
 * call. It plays by itself and pauses while the pointer is over the scene, a control has keyboard focus or the user
 * pressed "Pausar". With reduced motion every scene is a still frame and nothing advances by itself. Esc and "Pular"
 * call `onClose`; "Começar" on the last scene calls `onStart`.
 */
export function Tour({ onClose, onStart }: { onClose: () => void; onStart: () => void }) {
  const locale = useLocale()
  const text = TOUR[locale]
  const lines = pupilLines(locale)
  const [still] = useState(reducedMotion)
  const [step, setStep] = useState(0)
  const [time, setTime] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [held, setHeld] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)
  const pupil = useRef<PupilHandle>(null)
  const played = useRef(-1)
  const paused = hovered || focused || held
  const t = still ? SCENES[step].length : time

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    dialog.current?.focus()
    return () => {
      root.style.overflow = overflow
      before?.focus()
    }
  }, [])

  const ended = step === LAST && time >= SCENES[LAST].length

  useEffect(() => {
    if (still || paused || ended) return
    const timer = setInterval(() => setTime((t) => t + TICK), TICK)
    return () => clearInterval(timer)
  }, [still, paused, ended])

  useEffect(() => {
    if (still) return
    if (time >= SCENES[step].length && step < LAST) go(step + 1)
    for (const [at, event] of SCENES[step].cues) if (played.current < at && at <= time) pupil.current?.play([event])
    played.current = time
  })

  function go(next: number) {
    played.current = -1
    pupil.current?.play(['rest'])
    setStep(Math.min(LAST, Math.max(0, next)))
    setTime(0)
  }

  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowRight') go(step + 1)
    else if (e.key === 'ArrowLeft') go(step - 1)
    else if (e.key === 'Tab') {
      const all = [...(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [])]
      const first = all[0]
      const last = all[all.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
  }

  const book = notebookAt(step, t)
  const sections = { facts: book.facts, guesses: book.guess ? 1 : 0, doubts: book.doubts, exam: book.exam }
  const draft = step === 0 ? (t < 4000 ? typed(text.you, t, 600, 3600) : '') : step === 4 && t < 5200 ? typed(text.doubt.explain, t, 2300, 4800) : ''

  return createPortal(
    <div
      ref={dialog}
      className={styles.tour}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      aria-describedby="tour-caption"
      tabIndex={-1}
      data-pupil="orange"
      data-still={still || undefined}
      data-paused={paused || undefined}
      onKeyDown={keys}
      onFocus={(e) => setFocused(e.target.matches(':focus-visible:not([data-hold])') && e.target !== dialog.current)}
      onBlur={() => setFocused(false)}
    >
      <header className={styles.top}>
        <span className={styles.brand}>
          <PupilFront />
          <span id="tour-title" className={styles.label}>
            {text.label}
          </span>
        </span>
        <span className={styles.tools}>
          {!still && (
            <button type="button" className="quiet" data-hold onClick={() => setHeld(!paused)}>
              {paused ? text.play : text.pause}
            </button>
          )}
          <button type="button" className="quiet" onClick={onClose}>
            {text.skip}
          </button>
        </span>
      </header>

      <div className={styles.stage} data-scene={step} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
        <div className={styles.scene} aria-hidden="true" inert>
          <div className={styles.lesson} key={step}>
            <div className={styles.thread}>
              {step === 4 && t >= 300 && (
                <div className={styles.in}>
                  <DoubtCard
                    step={1}
                    total={1}
                    examiner="Seu Porquê"
                    tone={2}
                    question={text.doubt.question}
                    used={lines.none}
                    actions={text.doubt.actions.map((label) => ({ label, onSelect: () => {} }))}
                    noted={t >= 5800 ? 3 : undefined}
                    onToggle={() => {}}
                    onClose={() => {}}
                  />
                </div>
              )}
              {step === 3 && t >= 200 && (
                <div className={styles.in}>
                  <QuestionCard
                    step={2}
                    total={6}
                    examiner="Seu Porquê"
                    tone={2}
                    question={text.exam.question}
                    alternatives={text.facts.slice(0, 2).map((fact, i) => ({ fact: i + 1, text: fact }))}
                    scanning={t >= 1200 && t < 2800 ? Math.floor((t - 1200) / 500) % 3 : undefined}
                    marked={t >= 2800 ? [1] : []}
                    answer={t >= 3600 ? `${text.exam.answer} (${text.exam.used})` : undefined}
                    verdict={t >= 3600 ? 'right' : undefined}
                  />
                </div>
              )}
              {step === 3 && t >= 5200 && (
                <div className={`${styles.result} ${styles.in}`}>
                  <Stationery name="star" size={56} />
                  <span>
                    <b>{text.exam.score}</b>
                    <span className="muted small">{text.exam.round}</span>
                  </span>
                </div>
              )}
              {(step === 1 || step === 2 || (step === 0 && t >= 4000)) && <p className={`${styles.me} ${step === 0 ? styles.in : ''}`}>{text.you}</p>}
              {(step === 2 || (step === 1 && t >= 300)) && (
                <span className={`${styles.noted} ${step === 1 ? styles.in : ''}`}>
                  <Pill tone="pupil" dot="var(--pupil)">
                    {text.noted([1, 2])}
                  </Pill>
                </span>
              )}
              {(step === 2 || (step === 1 && t >= 1800)) && <p className={`${styles.pupil} ${step === 1 ? styles.in : ''}`}>{lines.noted}</p>}
              {step === 2 && t >= 500 && <p className={`${styles.pupil} ${styles.in}`}>{text.question}</p>}
              {step === 2 && t >= 4300 && <p className={`${styles.pupil} ${styles.in}`}>{text.guess}</p>}
              {step === 4 && t >= 5200 && <p className={`${styles.me} ${styles.in}`}>{text.doubt.explain}</p>}
              {step === 4 && t >= 5800 && (
                <span className={`${styles.noted} ${styles.in}`}>
                  <Pill tone="pupil" dot="var(--pupil)">
                    {text.noted([3])}
                  </Pill>
                </span>
              )}
              {step === 4 && t >= 6600 && <p className={`${styles.pupil} ${styles.in}`}>{lines.again}</p>}
            </div>
            <div className={styles.field} data-typing={draft ? true : undefined} data-sent={(step === 4 && t >= 5200) || undefined}>
              <span>{draft || text.field}</span>
              <span className={styles.send}>
                <Icon name="down" />
              </span>
            </div>
          </div>

          <div className={styles.side}>
            <div className={styles.character}>
              <DrawnPupil ref={pupil} color="var(--pupil-orange)" sections={sections} />
            </div>
            <section className={styles.notebook}>
              <p className={styles.title}>{text.notebook}</p>
              <p className="muted small">{text.counts(book.facts, book.guess ? 1 : 0)}</p>
              <ol className={styles.facts}>
                {text.facts.slice(0, book.facts).map((fact, i) => (
                  <li key={fact} className={styles.fly}>
                    <span className={styles.n}>{i + 1}</span>
                    {fact}
                  </li>
                ))}
                {book.guess && (
                  <li className={`${styles.fly} ${styles.guess}`}>
                    <span className={styles.n}>
                      <Icon name="linked" />
                    </span>
                    <span>
                      {text.guessRow}
                      <small className="muted">{text.guessFrom}</small>
                    </span>
                  </li>
                )}
              </ol>
            </section>
          </div>
        </div>
      </div>

      <footer className={styles.foot}>
        <p className={styles.where}>
          <span className={styles.hidden}>{text.step(step + 1, SCENES.length)}: </span>
          <span aria-hidden="true">{step + 1} · </span>
          {text.steps[step]}
        </p>
        <p id="tour-caption" className={styles.caption} aria-live="polite">
          {text.captions[step]}
        </p>
        <div className={styles.controls}>
          <button type="button" className="quiet" onClick={() => go(step - 1)} disabled={step === 0}>
            {text.previous}
          </button>
          <ol className={styles.dots}>
            {SCENES.map((scene, i) => (
              <li key={scene.length + text.steps[i]}>
                <button
                  type="button"
                  aria-label={text.steps[i]}
                  aria-current={i === step ? 'step' : undefined}
                  data-done={i < step || undefined}
                  onClick={() => go(i)}
                  style={{ '--scene': `${scene.length}ms` } as CSSProperties}
                />
              </li>
            ))}
          </ol>
          {step < LAST ? (
            <button type="button" className="quiet" onClick={() => go(step + 1)}>
              {text.next}
            </button>
          ) : (
            <button type="button" className="primary" onClick={onStart}>
              {text.start}
            </button>
          )}
        </div>
        <p className={`muted small ${styles.example}`}>{text.example}</p>
      </footer>
    </div>,
    document.body,
  )
}

/** The demo on the first visit to the shelf in this browser, remembered under `pupilo.tour` once closed. */
export function FirstTour() {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(localStorage.getItem(SEEN_KEY) === null), [])
  if (!open) return null
  const close = () => {
    localStorage.setItem(SEEN_KEY, '1')
    setOpen(false)
  }
  return <Tour onClose={close} onStart={close} />
}

/** A button that plays the demo again; "Começar" then leads to the shelf. */
export function WatchTour() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const text = TOUR[useLocale()]
  return (
    <>
      <button type="button" className="primary" onClick={() => setOpen(true)}>
        {text.watch}
      </button>
      {open && (
        <Tour
          onClose={() => setOpen(false)}
          onStart={() => {
            localStorage.setItem(SEEN_KEY, '1')
            router.push('/app')
          }}
        />
      )}
    </>
  )
}
