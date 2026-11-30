'use client'

import { useEffect, useRef, useState, useSyncExternalStore, ViewTransition } from 'react'
import { EXAMINERS } from '../../lib/core/examiners'
import { tap } from '../../lib/haptic'
import { ExaminerName, type ExaminerTone } from '../exam/ExaminerName'
import { Icon } from '../icon/Icon'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import styles from './HowItWorks.module.css'

const STEPS = [
  {
    title: 'Você Ensina',
    text: 'Para ensinar o seu pupilo, basta conversar com ele. Você pode falar ou escrever. Ele aprende só com você e não consulta nada além do que você explicar.',
  },
  {
    title: 'Os Especialistas Testam',
    text: 'Para saber se você ensinou tudo, três especialistas conversam com o seu pupilo e encontram o que ficou faltando ou pode ser mais bem explicado.',
  },
  {
    title: 'As Dúvidas Voltam',
    text: 'O que o pupilo não souber responder volta para você como dúvida. Assim você explica o que faltou e descobre o que reforçar no seu próprio conhecimento do assunto.',
  },
]

/** What each examiner asks, in the order of `EXAMINERS`. It matches the roles the exam prompt gives them. */
const ASKS = ['Pergunta fatos diretos', 'Pergunta as causas', 'Pergunta casos do dia a dia']

/** The cover colour is read from the page's styles, which the server does not have: nothing changes it afterwards. */
const never = () => () => {}
const orange = () => coverColor('orange')

/** When the sample fact of the first step is noted, after its bubble has entered. */
const NOTED_AFTER = 900

/**
 * In the second step the pupil ponders the examiners: once their cards have entered it looks at each in turn for
 * `LOOK` ms while the thinking face holds, then back at the user, and starts again after `ROUND` ms.
 */
const FIRST_LOOK = 600
const LOOK = 1500
const ROUND = 7500

/**
 * The product in three steps, one at a time. The pupil stays on screen and reacts while the scene beside it shows
 * the step: a fact being noted, the three examiners it looks at in turn while it thinks, a doubt coming back. The
 * sample topic has no prepared exam.
 */
export function HowItWorks() {
  const pupil = useRef<PupilHandle>(null)
  const cover = useSyncExternalStore(never, orange, () => '')
  const scene = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const [noted, setNoted] = useState(false)

  useEffect(() => {
    if (!cover) return
    if (at === 1) {
      const timers: ReturnType<typeof setTimeout>[] = []
      const look = (card: number | null) => {
        const box = card === null ? null : scene.current?.children[card]?.getBoundingClientRect()
        pupil.current?.look(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null)
      }
      const round = () => {
        pupil.current?.play(['exam.started'])
        EXAMINERS.forEach((_, i) => {
          timers.push(setTimeout(() => look(i), FIRST_LOOK + i * LOOK))
        })
        timers.push(setTimeout(() => look(null), FIRST_LOOK + EXAMINERS.length * LOOK))
        timers.push(setTimeout(round, ROUND))
      }
      round()
      return () => {
        for (const timer of timers) clearTimeout(timer)
        pupil.current?.look(null)
      }
    }
    if (at === 2) return pupil.current?.play(['question.unknown'])
    setNoted(false)
    pupil.current?.play(['turn.waiting'])
    const timer = setTimeout(() => {
      setNoted(true)
      pupil.current?.play(['fact.added'])
    }, NOTED_AFTER)
    return () => clearTimeout(timer)
  }, [at, cover])

  const go = (next: number) => {
    tap()
    setAt(next)
  }
  const step = STEPS[at]

  return (
    <section className={styles.how} data-pupil="orange" aria-roledescription="carrossel" aria-label="Como Funciona">
      <div className={styles.stage}>
        <ViewTransition name="pupil" share="pupil" default="none">
          <div className={styles.view}>
            {cover && <Pupil ref={pupil} color={cover} sections={{ facts: at || noted ? 1 : 0, guesses: 0, doubts: at === 2 ? 1 : 0, exam: null }} />}
          </div>
        </ViewTransition>
        <div key={at} ref={scene} className={styles.scene} aria-hidden={at !== 1}>
          {at === 0 && (
            <>
              <div className={styles.say} data-from="me">
                <span className="muted small">Você</span>
                <p className={styles.bubble}>A água do mar evapora com o calor do Sol.</p>
              </div>
              <div className={styles.say} data-from="pupil">
                <span className="muted small">Pupilo</span>
                <p className={styles.bubble}>Anotado no caderno · Fato 1</p>
              </div>
            </>
          )}
          {at === 1 &&
            EXAMINERS.map((name, i) => (
              <p key={name} className={styles.examiner}>
                <ExaminerName name={name} tone={(i + 1) as ExaminerTone} />
                <span>{ASKS[i]}</span>
              </p>
            ))}
          {at === 2 && (
            <div className={styles.doubt}>
              <ExaminerName name={EXAMINERS[1]} tone={2} />
              <b>Por que chove?</b>
              <span className="muted small">Eu não soube responder.</span>
            </div>
          )}
        </div>
      </div>

      <div className={styles.text} aria-live="polite">
        <span className="muted small">
          {at + 1} de {STEPS.length}
        </span>
        <h2>{step.title}</h2>
        <p>{step.text}</p>
      </div>

      <div className={styles.nav}>
        <button
          type="button"
          className="round"
          aria-label="Passo Anterior"
          data-tip="Anterior"
          data-tip-place="start"
          disabled={at === 0}
          onClick={() => go(at - 1)}
        >
          <Icon name="chevron_left" />
        </button>
        <div className={styles.dots}>
          {STEPS.map((s, i) => (
            <button key={s.title} type="button" aria-label={`Passo ${i + 1}: ${s.title}`} aria-current={i === at ? 'step' : undefined} onClick={() => go(i)} />
          ))}
        </div>
        <button
          type="button"
          className="round"
          aria-label="Próximo Passo"
          data-tip="Próximo"
          data-tip-place="end"
          disabled={at === STEPS.length - 1}
          onClick={() => go(at + 1)}
        >
          <Icon name="chevron_right" />
        </button>
      </div>
    </section>
  )
}
