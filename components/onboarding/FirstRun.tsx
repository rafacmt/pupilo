'use client'

import Link from 'next/link'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import { DIDNT_GET, OWN_WORDS } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { firstLesson, notedLine } from '../../lib/firstRun'
import { asksOwnWords, type Origin, originOf } from '../../lib/origin'
import { reducedMotion } from '../../lib/preferences'
import { AREAS, COLORS, KNOWN, type Known, newPupil, type PupilColor, type PupilRecord, suggestedTopics } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { WAKE_SECONDS } from '../pupil/reactions'
import { useVoice } from '../room/useVoice'
import create from '../shelf/CreatePupil.module.css'
import { OriginMark } from '../voice/OriginMark'
import styles from './FirstRun.module.css'

const STEPS = ['welcome', 'areas', 'teach', 'speech', 'name', 'topic', 'fact', 'noted', 'next'] as const
type Step = (typeof STEPS)[number]
const ABOUT: Step[] = ['areas', 'teach', 'speech']

/**
 * The first run, shown in place of the empty shelf: a welcome; three steps about the user (study areas, teaching by
 * speaking or writing where the browser can listen, the pupil's voice and the text size), kept as preferences; the
 * pupil's name and colour, its topic, the first fact taught, the notebook with that fact, and what the examiners
 * will do. The pupil is created at the end.
 */
export function FirstRun({ start }: { start: (pupil: PupilRecord) => void }) {
  const root = useRef<HTMLFormElement>(null)
  const pupil = useRef<PupilHandle>(null)
  const before = useRef('')
  const [step, setStep] = useState<Step>('welcome')
  const [preferences, set] = usePreferences()
  const [name, setName] = useState('')
  const [color, setColor] = useState<PupilColor>(COLORS[0].name)
  const [cover, setCover] = useState('')
  const [awake, setAwake] = useState(false)
  const [spoke, setSpoke] = useState(false)
  const [topic, setTopic] = useState('')
  const [known, setKnown] = useState<Known | null>(null)
  const [draft, setDraft] = useState('')
  const [pasted, setPasted] = useState(0)
  const [spoken, setSpoken] = useState(false)
  const [ownWords, setOwnWords] = useState<string | null>(null)
  const [lost, setLost] = useState(false)
  const [noting, setNoting] = useState(false)
  const [failed, setFailed] = useState(false)
  const [taught, setTaught] = useState<{ message: string; facts: Fact[]; how: Origin; reexplained: boolean } | null>(null)
  const voice = useVoice((text) => {
    setDraft(before.current ? `${before.current} ${text}` : text)
    setSpoken(true)
  })

  const order = STEPS.filter((s) => s !== 'teach' || voice.canListen)
  const at = order.indexOf(step)
  const about = ABOUT.includes(step)
  const topics = suggestedTopics(preferences.areas)
  const speaking = preferences.teach === 'speaking' && voice.canListen

  useEffect(() => setCover(awake ? coverColor(color) : getComputedStyle(document.documentElement).getPropertyValue('--pupil-blank').trim()), [awake, color])

  // The blank notebook becomes the pupil at the naming step: the cover takes its colour, the eyes open, then it speaks.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the naming step is reached, and only once
  useEffect(() => {
    if (step !== 'name' || spoke) return
    if (!awake) pupil.current?.play(['pupil.awoke'])
    setAwake(true)
    const timer = setTimeout(() => setSpoke(true), reducedMotion() ? 0 : WAKE_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [step])
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new step puts the cursor in its field, or on its button
  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[data-waiting], [data-about] [data-option], input:not([data-option]), textarea, button[type=submit]')?.focus()
  }, [step, noting])

  const facts = taught?.facts ?? []
  const pupilName = name.trim()
  const subject = topic.trim()
  const bubbles: Partial<Record<Step, string>> = {
    name: 'Oi! Acabei de abrir os olhos e ainda não tenho nome. Como você quer me chamar?',
    topic: `Prazer, eu sou ${pupilName}. O que você vai me ensinar?`,
    fact: noting ? 'Anotando…' : ownWords ? OWN_WORDS : lost ? DIDNT_GET[0] : `Me conta a primeira coisa sobre ${subject}.`,
    noted: notedLine(facts.length),
  }
  const bubble = step === 'name' && !spoke ? undefined : bubbles[step]

  function go(next: Step) {
    setStep(next)
    setFailed(false)
  }

  async function teach() {
    const message = draft.trim().replace(/\s+/g, ' ')
    if (!message || noting) return
    const pastedPart = Math.min(pasted, message.length)
    const how = originOf(pastedPart, spoken)
    setLost(false)
    setFailed(false)
    if (asksOwnWords(message, pastedPart, ownWords)) return setOwnWords(message)
    const reexplained = ownWords !== null && message !== ownWords && how !== 'pasted'
    setOwnWords(null)
    setTaught(null)
    setNoting(true)
    if (voice.listening) voice.listen()
    pupil.current?.play(['turn.waiting'])
    try {
      const { notebook } = await post<{ notebook: Fact[] }>('notes', { topic: subject, text: message })
      if (!notebook.length) {
        setLost(true)
        pupil.current?.play(['message.unclear'])
        return
      }
      setTaught({ message, facts: notebook, how, reexplained })
      setStep('noted')
      pupil.current?.play(['fact.added'])
      voice.speak(notedLine(notebook.length))
    } catch {
      setFailed(true)
      pupil.current?.play(['rest'])
    } finally {
      setNoting(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (step === 'name' && !pupilName) return
    if (step === 'topic' && !subject) return
    if (step === 'fact') return void teach()
    if (step === 'name') pupil.current?.play(['question.asked'])
    if (step !== 'next') return go(order[at + 1])
    const fresh = { ...newPupil(crypto.randomUUID(), pupilName, subject, color), ...(known && { known }) }
    start(taught ? { ...firstLesson(fresh, taught.message, taught.facts, taught.how), ...(taught.reexplained && { ownWords: 1 }) } : fresh)
  }

  const ready = step === 'name' ? pupilName : step === 'topic' ? subject : step === 'fact' ? draft.trim() && !noting : true
  const action = step === 'welcome' ? 'Começar' : step === 'fact' ? (noting ? 'Anotando…' : 'Ensinar') : step === 'next' ? 'Continuar a aula' : 'Continuar'

  return (
    <form
      ref={root}
      className={styles.run}
      data-step={step}
      data-about={about || undefined}
      data-pupil={awake ? color : undefined}
      onSubmit={submit}
      aria-labelledby={step === 'name' || step === 'topic' || (step === 'fact' && !noting) ? 'run-bubble' : 'run-title'}
    >
      {step !== 'welcome' && (
        <div className={styles.top}>
          <button type="button" className={`round ${styles.back}`} aria-label="Voltar" disabled={noting} onClick={() => go(order[at - 1])}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <div
            className={styles.progress}
            style={{ gridTemplateColumns: `repeat(${order.length - 1}, 1fr)` }}
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={order.length - 1}
            aria-valuenow={at}
            aria-label={`Passo ${at} de ${order.length - 1}`}
          >
            {order.slice(1).map((s, i) => (
              <i key={s} data-done={i < at || undefined} />
            ))}
          </div>
        </div>
      )}

      <div className={styles.body}>
        <div className={styles.scene}>
          {cover && (
            <Pupil
              ref={pupil}
              color={cover}
              asleep
              sections={{ facts: step === 'noted' ? facts.length : 0, guesses: 0, doubts: 0, exam: null }}
              className={styles.view}
            />
          )}
          {bubble && (
            <p id="run-bubble" className={styles.bubble} aria-live="polite">
              {bubble}
            </p>
          )}
        </div>

        {step === 'welcome' && (
          <div className={styles.copy}>
            <h1 id="run-title">Este é um caderno em branco.</h1>
            <p className="muted">Quando você cria um pupilo, o caderno abre os olhos. Tudo o que ele souber, vai ter aprendido com você.</p>
          </div>
        )}

        {step === 'areas' && (
          <fieldset className={styles.question} data-about>
            <legend id="run-title">O que você quer estudar?</legend>
            <p className="muted small">Os assuntos sugeridos ao criar um pupilo vêm das áreas escolhidas. Pode ser mais de uma, ou nenhuma.</p>
            <div className={styles.options}>
              {AREAS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  data-option
                  aria-pressed={preferences.areas.includes(a.value)}
                  onClick={() =>
                    set({ areas: preferences.areas.includes(a.value) ? preferences.areas.filter((x) => x !== a.value) : [...preferences.areas, a.value] })
                  }
                >
                  {a.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step === 'teach' && (
          <fieldset className={styles.question} data-about>
            <legend id="run-title">Como você prefere ensinar?</legend>
            <p className="muted small">Com Falando, o microfone é o botão principal quando você ensina. O campo de texto continua lá.</p>
            <div className={styles.options}>
              {(
                [
                  ['speaking', 'Falando'],
                  ['writing', 'Escrevendo'],
                ] as const
              ).map(([value, label]) => (
                <button key={value} type="button" data-option aria-pressed={preferences.teach === value} onClick={() => set({ teach: value })}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step === 'speech' && (
          <div className={styles.fields} data-about>
            <h1 id="run-title" className={styles.title}>
              Como o pupilo fala com você?
            </h1>
            <fieldset className={styles.question}>
              <legend>Voz do pupilo</legend>
              {voice.canSpeak ? (
                <>
                  <p className="muted small">Lê em voz alta o que o pupilo diz na aula, com uma voz instalada neste aparelho.</p>
                  <div className={styles.options}>
                    {(
                      [
                        [false, 'Voz ligada'],
                        [true, 'Só texto'],
                      ] as const
                    ).map(([muted, label]) => (
                      <button
                        key={label}
                        type="button"
                        data-option
                        aria-pressed={voice.muted === muted}
                        onClick={() => voice.muted !== muted && voice.toggleMute()}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="muted small">Este navegador não tem uma voz em português do Brasil neste aparelho, então o pupilo não fala.</p>
              )}
            </fieldset>
            <fieldset className={styles.question}>
              <legend>Tamanho do texto</legend>
              <p className="muted small">Maior aumenta o texto de todas as telas neste navegador.</p>
              <div className={styles.options}>
                {(
                  [
                    ['normal', 'Texto normal'],
                    ['larger', 'Texto maior'],
                  ] as const
                ).map(([value, label]) => (
                  <button key={value} type="button" data-option aria-pressed={preferences.text === value} onClick={() => set({ text: value })}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {step === 'name' && (
          <div className={styles.fields}>
            <label className={create.field}>
              <span>Nome do pupilo</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="off" placeholder="Um nome curto" />
            </label>
            <fieldset className={create.field}>
              <legend>Cor</legend>
              <div className={create.swatches}>
                {COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={create.swatch}
                    style={{ background: `var(--pupil-${c.name})` }}
                    aria-label={c.label}
                    aria-pressed={color === c.name}
                    onClick={() => {
                      setColor(c.name)
                      pupil.current?.play(['fact.added'])
                    }}
                  />
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {step === 'topic' && (
          <div className={styles.fields}>
            <div className={create.field}>
              <label htmlFor="topic">Assunto</label>
              <div className={styles.options}>
                {topics.map((t) => (
                  <button key={t} type="button" data-option aria-pressed={topic === t} onClick={() => setTopic(t)}>
                    {t}
                  </button>
                ))}
              </div>
              <input
                id="topic"
                value={topics.includes(topic) ? '' : topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={80}
                autoComplete="off"
                placeholder="Um assunto que você estuda"
              />
              <p className="muted small">Escolha algo que caiba em uma conversa. Um capítulo funciona melhor do que uma matéria inteira.</p>
            </div>
            {subject && (
              <fieldset className={create.field}>
                <legend>
                  Quanto você já sabe sobre {subject}? <span className="muted">Opcional</span>
                </legend>
                <div className={styles.options}>
                  {KNOWN.map((k) => (
                    <button
                      key={k.value}
                      type="button"
                      data-option
                      aria-pressed={known === k.value}
                      onClick={() => setKnown(known === k.value ? null : k.value)}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        )}

        {step === 'fact' && !noting && (
          <div className={styles.fields}>
            {speaking && (
              <button
                type="button"
                className={`round ${styles.speak}`}
                data-listening={voice.listening || undefined}
                onClick={() => {
                  before.current = draft.trim()
                  voice.listen()
                }}
                aria-pressed={voice.listening}
                aria-label={voice.listening ? 'Parar de ouvir' : 'Falar'}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {voice.listening ? (
                    <rect x="7" y="7" width="10" height="10" rx="2" />
                  ) : (
                    <path d="M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3" />
                  )}
                </svg>
              </button>
            )}
            <div className={styles.say}>
              <textarea
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value)
                  if (!e.target.value) {
                    setPasted(0)
                    setSpoken(false)
                  }
                }}
                onPaste={(e) => setPasted(pasted + e.clipboardData.getData('text').length)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    e.currentTarget.form?.requestSubmit()
                  }
                }}
                rows={3}
                maxLength={500}
                aria-label={`O que ${pupilName} vai aprender primeiro`}
                aria-describedby="say-hint"
              />
              {voice.canListen && !speaking && (
                <button
                  type="button"
                  className={`round ${styles.mic}`}
                  data-listening={voice.listening || undefined}
                  onClick={() => {
                    before.current = draft.trim()
                    voice.listen()
                  }}
                  aria-pressed={voice.listening}
                  aria-label={voice.listening ? 'Parar de ouvir' : 'Falar'}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {voice.listening ? (
                      <rect x="7" y="7" width="10" height="10" rx="2" />
                    ) : (
                      <path d="M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3" />
                    )}
                  </svg>
                </button>
              )}
            </div>
            <p id="say-hint" className="muted small">
              Com as suas palavras. Uma frase basta.
            </p>
            {failed && (
              <div className={styles.failed} role="alert">
                <p>Não deu para anotar agora. Tente de novo ou comece do zero.</p>
                <button type="button" className="quiet" onClick={() => go('next')}>
                  Começar do zero
                </button>
              </div>
            )}
          </div>
        )}

        {((step === 'fact' && noting) || step === 'noted') && (
          <section className={styles.page} aria-labelledby="run-title" data-waiting={noting || undefined} tabIndex={noting ? -1 : undefined}>
            <h1 id="run-title">Caderno de {pupilName} · Fatos</h1>
            <ol>
              {noting ? (
                <li data-empty>
                  <span>1</span>
                  <i />
                </li>
              ) : (
                facts.map((f) => (
                  <li key={f.n}>
                    <span>{f.n}</span>
                    <p>
                      {f.text} {taught && <OriginMark how={taught.how} />}
                    </p>
                  </li>
                ))
              )}
            </ol>
          </section>
        )}

        {step === 'next' && (
          <div className={styles.copy}>
            <div className={styles.dots} aria-hidden="true">
              <span className={styles.dot} data-tone="1" />
              <span className={styles.dot} data-tone="2" />
              <span className={styles.dot} data-tone="3" />
            </div>
            <h1 id="run-title">Três especialistas vão testar {pupilName}.</h1>
            <p className="muted">Ele responde só com o que está no caderno. O que ele não souber volta para você como dúvida.</p>
          </div>
        )}
      </div>

      <footer className={styles.foot}>
        <button type="submit" className="primary" disabled={!ready}>
          {action}
        </button>
        {step === 'welcome' && (
          <>
            <p className="muted small">O pupilo é uma inteligência artificial. Sem cadastro. Fica neste navegador.</p>
            <nav className={`small ${styles.links}`}>
              <Link href="/settings/about">Como funciona</Link>
              <Link href="/settings">Preferências</Link>
              <Link href="/settings/privacy">Privacidade</Link>
            </nav>
          </>
        )}
      </footer>
    </form>
  )
}
