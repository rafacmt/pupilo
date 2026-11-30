'use client'

import Link from 'next/link'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import { DIDNT_GET, OWN_WORDS } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { firstLesson, notedLine, notedTag } from '../../lib/firstRun'
import { asksOwnWords, type Origin, originOf } from '../../lib/origin'
import { reducedMotion } from '../../lib/preferences'
import { AREAS, type Area, COLORS, KNOWN, type Known, newPupil, type PupilColor, type PupilRecord, suggestedTopics, TOPICS } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { isObscene } from '../../lib/topic'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { WAKE_SECONDS } from '../pupil/reactions'
import { useVoice } from '../room/useVoice'
import create from '../shelf/CreatePupil.module.css'
import { Pill } from '../shell/Pill'
import { OriginMark } from '../voice/OriginMark'
import styles from './FirstRun.module.css'

const STEPS = ['welcome', 'name', 'topic', 'fact', 'noted', 'next'] as const
type Step = (typeof STEPS)[number]

const SHORT: Record<Area, string> = { languages: 'Linguagens', math: 'Matemática', nature: 'Natureza', humanities: 'Humanas' }

/** Which exam a topic gets. A topic has the hand-written one in its first round by the rule the answer-key route uses. */
const examLine = (topic: string) =>
  TOPICS.some((t) => t.toLowerCase() === topic.toLowerCase().replace(/[?.!\s]+$/, ''))
    ? 'Prova fixa na 1ª rodada: as mesmas 6 perguntas para todo mundo, escritas pela equipe do Pupilo. Da 2ª rodada em diante, as perguntas são escritas pelo modelo.'
    : 'A prova deste assunto é escrita pelo modelo na hora. Ela muda de uma pessoa para outra.'

const MIC = 'M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3'

/**
 * The first run, shown in place of the empty shelf: a welcome that says what the user will do, the pupil's name and
 * colour, its topic (with the study areas as filters), the first fact taught, the notebook with that fact, and what
 * the examiners will do. Three screens come before the fact. The pupil is created at the end.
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

  const at = STEPS.indexOf(step)
  const topics = suggestedTopics(preferences.areas)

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
    root.current?.querySelector<HTMLElement>('[data-waiting], input, textarea, button[type=submit]')?.focus()
  }, [step, noting])

  const facts = taught?.facts ?? []
  const pupilName = name.trim()
  const subject = topic.trim()
  const refused = isObscene(subject)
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
      pupil.current?.play(['request.failed', 'rest'])
    } finally {
      setNoting(false)
    }
  }

  /** The pupil, with a blank notebook, and the lesson open with what the user wrote back in the field. */
  function later() {
    const text = draft.trim().replace(/\s+/g, ' ')
    const fresh = { ...newPupil(crypto.randomUUID(), pupilName, subject, color), ...(known && { known }) }
    start({ ...fresh, unsent: { text, pasted: Math.min(pasted, text.length), spoken } })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (step === 'name' && !pupilName) return
    if (step === 'topic' && (!subject || refused)) return
    if (step === 'fact') return void teach()
    if (step === 'name') pupil.current?.play(['pupil.named', 'question.asked'])
    if (step !== 'next') return go(STEPS[at + 1])
    if (!taught) return
    const fresh = { ...newPupil(crypto.randomUUID(), pupilName, subject, color), ...(known && { known }) }
    start({ ...firstLesson(fresh, taught.message, taught.facts, taught.how), ...(taught.reexplained && { ownWords: 1 }) })
  }

  const ready = step === 'name' ? pupilName : step === 'topic' ? subject && !refused : step === 'fact' ? draft.trim() && !noting : true
  const teachLabel = noting ? 'Anotando…' : failed ? 'Tentar de novo' : 'Ensinar'
  const action = { welcome: 'Começar', fact: teachLabel, next: 'Continuar a aula' }[step as string] ?? 'Continuar'

  return (
    <form
      ref={root}
      className={styles.run}
      data-step={step}
      data-pupil={awake ? color : undefined}
      onSubmit={submit}
      aria-labelledby={step === 'name' || step === 'topic' || (step === 'fact' && !noting) ? 'run-bubble' : 'run-title'}
    >
      {step !== 'welcome' && (
        <div className={styles.top}>
          <button type="button" className={`round ${styles.back}`} aria-label="Voltar" disabled={noting} onClick={() => go(STEPS[at - 1])}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <div
            className={styles.progress}
            style={{ gridTemplateColumns: `repeat(${STEPS.length - 1}, 1fr)` }}
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={STEPS.length - 1}
            aria-valuenow={at}
            aria-label={`Passo ${at} de ${STEPS.length - 1}`}
          >
            {STEPS.slice(1).map((s, i) => (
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
            <div className={styles.say}>
              {step === 'noted' && (
                <Pill tone="pupil" dot="var(--pupil)">
                  {notedTag(facts)}
                </Pill>
              )}
              <p id="run-bubble" className={styles.bubble} aria-live="polite">
                {bubble}
              </p>
            </div>
          )}
        </div>

        {step === 'welcome' && (
          <div className={styles.copy}>
            <h1 id="run-title">Este é um caderno em branco.</h1>
            <p>Você ensina um assunto com as suas palavras. O pupilo anota e só sabe o que você explicou.</p>
            <p>Depois, três especialistas fazem 6 perguntas a ele. O que ele não souber volta para você.</p>
            <p className="muted">Ele não corrige você: se você ensinar algo errado, ele anota do mesmo jeito.</p>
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
              <fieldset className={styles.areas}>
                <legend className={styles.hidden}>Áreas dos assuntos sugeridos</legend>
                {AREAS.map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    aria-label={a.label}
                    aria-pressed={preferences.areas.includes(a.value)}
                    onClick={() =>
                      set({ areas: preferences.areas.includes(a.value) ? preferences.areas.filter((x) => x !== a.value) : [...preferences.areas, a.value] })
                    }
                  >
                    {SHORT[a.value]}
                  </button>
                ))}
              </fieldset>
              <div className={styles.options}>
                {topics.map((t) => (
                  <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(t)}>
                    {t}
                    {topic === t && <span className="muted small">{examLine(t)}</span>}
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
              {refused ? (
                <p className="small" role="alert">
                  Escolha outro assunto para o seu pupilo.
                </p>
              ) : (
                <p className="muted small" aria-live="polite">
                  {subject && !topics.includes(topic)
                    ? examLine(subject)
                    : 'Escolha algo que caiba em uma conversa. Um capítulo funciona melhor do que uma matéria inteira.'}
                </p>
              )}
            </div>
            {subject && !refused && (
              <fieldset className={create.field}>
                <legend>
                  Quanto você já sabe sobre {subject}? <span className="muted">Opcional</span>
                </legend>
                <div className={styles.options}>
                  {KNOWN.map((k) => (
                    <button key={k.value} type="button" aria-pressed={known === k.value} onClick={() => setKnown(known === k.value ? null : k.value)}>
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
            </div>
            <p id="say-hint" className="muted small">
              Com as suas palavras. Uma frase basta.
            </p>
            {voice.canListen && (
              <button
                type="button"
                className={`quiet ${styles.speak}`}
                data-listening={voice.hearing || undefined}
                onClick={() => {
                  if (!voice.listening) before.current = draft.trim()
                  voice.listen()
                }}
                aria-pressed={voice.listening}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {voice.listening ? <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /> : <path d={MIC} />}
                </svg>
                {voice.listening ? (voice.hearing ? 'Parar de ouvir' : 'Ligando o microfone…') : 'Toque e fale'}
              </button>
            )}
            {failed && (
              <div className={styles.failed} role="alert">
                <p>Não deu para anotar agora. O seu texto continua aqui.</p>
                <button type="button" className="quiet" onClick={later}>
                  Enviar depois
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
              <Link href="/about">Como funciona</Link>
              <Link href="/settings">Preferências</Link>
              <Link href="/settings/privacy">Privacidade</Link>
            </nav>
          </>
        )}
      </footer>
    </form>
  )
}
