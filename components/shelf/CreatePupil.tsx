'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import type { Fact } from '../../lib/core/notebook'
import { tap } from '../../lib/haptic'
import { COLORS, newPupil, type PupilColor, type PupilRecord, TOPICS } from '../../lib/pupils'
import { useDialog } from '../dialog/useDialog'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import styles from './CreatePupil.module.css'

const BLANK = { facts: 0, guesses: 0, doubts: 0, exam: null }
const STEPS = 3

/**
 * The modal that creates a pupil in three steps, the pupil asking in a bubble: its name and cover colour, its
 * topic, and whether it starts from nothing or already knows something the user writes down now. Texts are the
 * branding drafts. What the user writes goes through the note step and becomes the user's own facts.
 */
export function CreatePupil({ close, create }: { close: () => void; create: (pupil: PupilRecord) => void }) {
  const { ref, dismiss, props } = useDialog(close)
  const pupil = useRef<PupilHandle>(null)
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [topic, setTopic] = useState('')
  const [color, setColor] = useState<PupilColor>(COLORS[0].name)
  const [cover, setCover] = useState('')
  const [knows, setKnows] = useState(false)
  const [prior, setPrior] = useState('')
  const [noting, setNoting] = useState(false)
  const [failed, setFailed] = useState(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: each new step puts the cursor in its field
  useEffect(() => ref.current?.querySelector<HTMLElement>('input:not([type=radio]), textarea')?.focus(), [step])
  useEffect(() => setCover(coverColor(color)), [color])

  const ready = [name.trim(), topic.trim(), !knows || prior.trim()][step - 1]
  const bubble = [
    'Oi! Eu ainda não tenho nome. Como você quer me chamar?',
    `Prazer, eu sou ${name.trim()}. O que você vai me ensinar?`,
    `Eu começo do zero ou você já quer me contar um pouco de ${topic.trim()}?`,
  ][step - 1]

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready) return
    if (step < STEPS) {
      setStep(step + 1)
      pupil.current?.play(['question.asked'])
      return
    }
    const fresh = newPupil(crypto.randomUUID(), name.trim(), topic.trim(), color)
    if (!knows) return create(fresh)
    setNoting(true)
    setFailed(false)
    try {
      const text = prior
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => (/[.!?]$/.test(l) ? l : `${l}.`))
        .join(' ')
      const { notebook } = await post<{ notebook: Fact[] }>('notes', { topic: fresh.topic, text })
      create({ ...fresh, notebook })
    } catch {
      setFailed(true)
    } finally {
      setNoting(false)
    }
  }

  return (
    <dialog {...props} className={styles.dialog} aria-labelledby="create-title">
      <form className={styles.sheet} onSubmit={submit}>
        <div className={styles.intro}>
          <header>
            <div>
              <h2 id="create-title">Novo Pupilo</h2>
              <p className="muted small">
                Passo {step} de {STEPS}
              </p>
            </div>
            <button type="button" className="close" aria-label="Fechar" onClick={dismiss}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>
          <div className={styles.progress} role="progressbar" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step} aria-label="Progresso">
            <i style={{ scale: `${step / STEPS} 1` }} />
          </div>
          <div className={styles.preview}>
            {cover && <Pupil ref={pupil} color={cover} sections={BLANK} className={styles.view} />}
            <p className={styles.bubble} aria-live="polite">
              {bubble}
            </p>
          </div>
        </div>

        <div key={step} className={styles.body}>
          {step === 1 && (
            <>
              <div className="field">
                <label className="label" htmlFor="name">
                  Nome do Pupilo
                </label>
                <input
                  id="name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={16}
                  autoComplete="off"
                  placeholder="Um nome curto"
                />
              </div>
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
                        tap()
                        setColor(c.name)
                        pupil.current?.play(['fact.added'])
                      }}
                    />
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === 2 && (
            <div className={styles.group}>
              <div className="field">
                <label className="label" htmlFor="topic">
                  Assunto
                </label>
                <input
                  id="topic"
                  className="input"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  maxLength={80}
                  autoComplete="off"
                  placeholder="Um assunto que você estuda"
                />
              </div>
              <div className={styles.chips}>
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`tint ${styles.chip}`}
                    onClick={() => {
                      tap()
                      setTopic(t)
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <p className="muted small">Prefira um assunto pequeno, como um capítulo, em vez da matéria inteira.</p>
            </div>
          )}

          {step === 3 && (
            <div role="radiogroup" aria-labelledby="start-label" className="field">
              <span id="start-label" className="label">
                O Que Ele Já Sabe?
              </span>
              <div className={styles.group}>
                <label className={`tint ${styles.card}`}>
                  <input
                    type="radio"
                    name="start"
                    checked={!knows}
                    onChange={() => {
                      tap()
                      setKnows(false)
                    }}
                  />
                  <span>
                    <b>Começar do Zero</b>
                    <em>Recomendado</em>
                    <small>O caderno começa em branco e você ensina tudo na conversa.</small>
                  </span>
                </label>
                <label className={`tint ${styles.card}`}>
                  <input
                    type="radio"
                    name="start"
                    checked={knows}
                    onChange={() => {
                      tap()
                      setKnows(true)
                    }}
                  />
                  <span>
                    <b>Já Sabe um Pouco</b>
                    <small>Você escreve o que {name.trim()} já sabe antes da primeira aula.</small>
                  </span>
                </label>
                {knows && (
                  <div className="field appear">
                    <label className="label" htmlFor="prior">
                      Fatos Iniciais
                    </label>
                    <textarea
                      id="prior"
                      className="input"
                      value={prior}
                      onChange={(e) => setPrior(e.target.value)}
                      rows={1}
                      maxLength={1000}
                      placeholder="Uma frase por linha"
                    />
                  </div>
                )}
                {failed && (
                  <div className="notice appear" role="alert">
                    <p>Não deu para anotar agora. Você pode começar do zero.</p>
                    <button type="submit" className="danger">
                      Tentar de Novo
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <footer>
          <button type="button" className="quiet" onClick={() => (step > 1 ? setStep(step - 1) : dismiss())}>
            {step > 1 ? 'Voltar' : 'Cancelar'}
          </button>
          <button type="submit" className="primary" disabled={!ready || noting} aria-busy={noting}>
            {step < STEPS ? 'Continuar' : 'Criar Pupilo'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
