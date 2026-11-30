'use client'

import Link from 'next/link'
import { type FormEvent, useEffect, useRef, useState, ViewTransition } from 'react'
import { post } from '../../lib/api'
import type { PupilEvent } from '../../lib/core/events'
import { DIDNT_GET, OWN_WORDS } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { firstLesson, notedLine, notedTag } from '../../lib/firstRun'
import { asksOwnWords, type Origin, originOf } from '../../lib/origin'
import { COLORS, KNOWN, type Known, newPupil, type PupilColor, type PupilRecord, TOPICS } from '../../lib/pupils'
import { isObscene } from '../../lib/topic'
import { Icon } from '../icon/Icon'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import room from '../room/Room.module.css'
import { useVoice } from '../room/useVoice'
import { OriginMark } from '../voice/OriginMark'
import styles from './FirstRun.module.css'
import { BackArrow } from './PageShell'

const BARS = 4

/**
 * The first run, shown in place of the empty shelf: a welcome, the pupil's name and colour, its topic, the first
 * fact taught, the notebook with that fact, and what the examiners will do. The pupil is created at the end.
 * With `leave`, it is "Novo Pupilo": it starts at the name, and the back button there calls `leave`.
 */
export function FirstRun({ start, leave }: { start: (pupil: PupilRecord) => void; leave?: () => void }) {
  const root = useRef<HTMLFormElement>(null)
  const pupil = useRef<PupilHandle>(null)
  const before = useRef('')
  const [step, setStep] = useState(leave ? 2 : 1)
  const [name, setName] = useState('')
  const [color, setColor] = useState<PupilColor>(COLORS[0].name)
  const [cover, setCover] = useState('')
  const [topic, setTopic] = useState('')
  const [known, setKnown] = useState<Known | null>(null)
  const [draft, setDraft] = useState('')
  const [pasted, setPasted] = useState(0)
  const [spoken, setSpoken] = useState(false)
  const [ownWords, setOwnWords] = useState<string | null>(null)
  const [lost, setLost] = useState(false)
  const [noting, setNoting] = useState(false)
  const [failed, setFailed] = useState(false)
  const [taught, setTaught] = useState<{ message: string; facts: Fact[]; how: Origin } | null>(null)
  const voice = useVoice((text) => {
    setDraft(before.current ? `${before.current} ${text}` : text)
    setSpoken(true)
  })

  useEffect(() => setCover(coverColor(color)), [color])
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new step puts the cursor in its field, or on its button
  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[data-waiting], input:not([data-option]), textarea, button[type=submit]')?.focus()
  }, [step, noting])

  const facts = taught?.facts ?? []
  const pupilName = name.trim()
  const subject = topic.trim()
  const refused = isObscene(subject)
  const bubble = noting
    ? 'Anotando…'
    : [
        '',
        'Oi! Eu ainda não tenho nome. Como você quer me chamar?',
        `Prazer, eu sou ${pupilName}. O que você vai me ensinar?`,
        ownWords ? OWN_WORDS : lost ? DIDNT_GET[0] : `Me conta a primeira coisa sobre ${subject}.`,
        notedLine(facts.length),
      ][step - 1]

  function go(next: number) {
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
      setTaught({ message, facts: notebook, how })
      setStep(5)
      pupil.current?.play(['fact.added'])
      voice.speak(notedLine(notebook.length))
    } catch {
      setFailed(true)
      pupil.current?.play(['request.failed', 'rest'])
    } finally {
      setNoting(false)
    }
  }

  function finish() {
    const fresh = { ...newPupil(crypto.randomUUID(), pupilName, subject, color), ...(known && { known }) }
    const text = draft.trim().replace(/\s+/g, ' ')
    if (taught) return start(firstLesson(fresh, taught.message, taught.facts, taught.how))
    start(text ? { ...fresh, unsent: { text, pasted: Math.min(pasted, text.length), spoken } } : fresh)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (step === 1) {
      pupil.current?.play(['rest'])
      return go(2)
    }
    if (step === 2 && pupilName) {
      pupil.current?.play(['pupil.named', 'question.asked'])
      return go(3)
    }
    if (step === 3 && subject && !refused) return go(4)
    if (step === 4) return void teach()
    if (step === 5) return go(6)
    if (step === 6) finish()
  }

  const ready = [true, pupilName, subject && !refused, draft.trim() && !noting, true, true][step - 1]
  const asking = step === 2 || step === 3 || (step === 4 && !noting)
  const hover = (event: PupilEvent) =>
    step === 1 ? { onPointerEnter: () => pupil.current?.play([event]), onPointerLeave: () => pupil.current?.play(['rest']) } : {}
  const action = ['Começar', 'Continuar', 'Continuar', noting ? 'Anotando…' : 'Ensinar', 'Continuar', 'Continuar a Aula'][step - 1]

  return (
    <form
      ref={root}
      className={styles.run}
      data-step={step}
      data-pupil={step > 1 ? color : undefined}
      onSubmit={submit}
      aria-labelledby={asking ? 'run-bubble' : 'run-title'}
    >
      {step > 1 && step < 6 && (
        <div className={styles.top}>
          <button
            type="button"
            className="round"
            aria-label="Voltar"
            data-tip="Voltar"
            data-tip-place="below start"
            disabled={noting}
            onClick={() => (leave && step === 2 ? leave() : go(step - 1))}
          >
            <BackArrow />
          </button>
          <div className={styles.progress} role="progressbar" aria-valuemin={1} aria-valuemax={BARS} aria-valuenow={step - 1} aria-label="Progresso">
            {Array.from({ length: BARS }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the segments are fixed and never reorder
              <i key={i} data-done={i < step - 1 || undefined} />
            ))}
          </div>
        </div>
      )}

      <div className={styles.body}>
        <div className={styles.scene}>
          <ViewTransition name="pupil" share="pupil" default="none">
            <div className={styles.view}>
              {cover && <Pupil ref={pupil} color={cover} sections={{ facts: step === 5 ? facts.length : 0, guesses: 0, doubts: 0, exam: null }} />}
            </div>
          </ViewTransition>
          {step > 1 && step < 6 && (
            <div className={styles.said}>
              {step === 5 && <p className={room.noted}>{notedTag(facts)}</p>}
              <p id="run-bubble" className={room.pupil} aria-live="polite">
                {bubble}
              </p>
            </div>
          )}
        </div>

        {step === 1 && (
          <div className={styles.copy}>
            <h1 id="run-title">Este É um Pupilo</h1>
            <p className="muted">Ele é um livro em branco e não sabe nada. Você ensina um assunto a ele e, nesse processo, testa e reforça o que sabe.</p>
          </div>
        )}

        {step === 2 && (
          <div className={styles.fields}>
            <label className="field">
              <span className="label">Nome do Pupilo</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="off" placeholder="Um nome curto" />
            </label>
            <fieldset className="field">
              <legend className="label">Cor</legend>
              <div className={styles.swatches}>
                {COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={`tint ${styles.swatch}`}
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

        {step === 3 && (
          <div className={styles.fields}>
            <div className={styles.group}>
              <label className="label" htmlFor="topic">
                Assunto
              </label>
              <div className={styles.options}>
                {TOPICS.map((t) => (
                  <button key={t} type="button" data-option aria-pressed={topic === t} onClick={() => setTopic(t)}>
                    {t}
                  </button>
                ))}
              </div>
              <input
                id="topic"
                value={TOPICS.includes(topic) ? '' : topic}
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
                <p className="muted small">Prefira um assunto pequeno, como um capítulo, em vez da matéria inteira.</p>
              )}
            </div>
            {subject && !refused && (
              <fieldset className="field">
                <legend className="label">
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

        {step === 4 && !noting && (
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
                rows={1}
                maxLength={500}
                placeholder={voice.listening ? (voice.hearing ? 'Ouvindo…' : 'Ligando o microfone…') : `Ensine algo para ${pupilName}…`}
                aria-label={`O que ${pupilName} vai aprender primeiro`}
                aria-describedby="say-hint"
              />
              {voice.canListen && (
                <button
                  type="button"
                  className={`round ${styles.mic}`}
                  data-listening={voice.hearing || undefined}
                  onClick={() => {
                    if (!voice.listening) before.current = draft.trim()
                    voice.listen()
                  }}
                  aria-pressed={voice.listening}
                  aria-label={voice.listening ? 'Parar de ouvir' : 'Falar'}
                >
                  <Icon name={voice.listening ? 'stop' : 'mic'} />
                </button>
              )}
            </div>
            <p id="say-hint" className="muted small">
              Explique do seu jeito. Uma frase basta.
            </p>
            {voice.stopped && (
              <p className="muted small" role="status">
                {voice.stopped}
              </p>
            )}
            {failed && (
              <div className={styles.failed} role="alert">
                <p>Não deu para anotar agora. O seu texto fica guardado para você enviar de novo na aula.</p>
                <button type="button" className="quiet" onClick={finish}>
                  Enviar Depois
                </button>
              </div>
            )}
          </div>
        )}

        {((step === 4 && noting) || step === 5) && (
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

        {step === 6 && (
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
        <button type="submit" className="primary" disabled={!ready} {...hover('hover.start')}>
          {action}
        </button>
        {step === 1 && (
          <>
            <Link href="/about" className="quiet" {...hover('hover.about')}>
              Como Funciona
            </Link>
            <nav className={`small ${styles.links}`}>
              <Link href="/me" className="tint">
                Importar Pupilo
              </Link>
              <Link href="/preferences" className="tint" {...hover('hover.preferences')}>
                Preferências
              </Link>
              <Link href="/privacy" className="tint" {...hover('hover.privacy')}>
                Privacidade
              </Link>
            </nav>
          </>
        )}
      </footer>
    </form>
  )
}
