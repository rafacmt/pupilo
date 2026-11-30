'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import type { Fact } from '../../lib/core/notebook'
import { COLORS, newPupil, type PupilColor, type PupilRecord, suggestedTopics } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { isObscene } from '../../lib/topic'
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
  const dialog = useRef<HTMLDialogElement>(null)
  const pupil = useRef<PupilHandle>(null)
  const [step, setStep] = useState(1)
  const [preferences] = usePreferences()
  const [name, setName] = useState('')
  const [topic, setTopic] = useState('')
  const [color, setColor] = useState<PupilColor>(COLORS[0].name)
  const [cover, setCover] = useState('')
  const [knows, setKnows] = useState(false)
  const [prior, setPrior] = useState('')
  const [noting, setNoting] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => dialog.current?.showModal(), [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new step puts the cursor in its field
  useEffect(() => dialog.current?.querySelector<HTMLElement>('input:not([type=radio]), textarea')?.focus(), [step])
  useEffect(() => setCover(coverColor(color)), [color])

  const refused = isObscene(topic.trim())
  const ready = [name.trim(), topic.trim() && !refused, !knows || prior.trim()][step - 1]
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
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="create-title" onClose={close}>
      <form className={styles.sheet} onSubmit={submit}>
        <header>
          <div>
            <h2 id="create-title">Novo pupilo</h2>
            <p className="muted small">Passo {step} de 3</p>
          </div>
          <button type="button" className="close" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <div
          className={styles.progress}
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEPS}
          aria-valuenow={step}
          aria-label={`Passo ${step} de ${STEPS}`}
        >
          <i style={{ width: `${(step / STEPS) * 100}%` }} />
        </div>
        <div className={styles.preview}>
          {cover && <Pupil ref={pupil} color={cover} sections={BLANK} className={styles.view} />}
          <p className={styles.bubble} aria-live="polite">
            {bubble}
          </p>
        </div>

        {step === 1 && (
          <>
            <label className={styles.field}>
              <span>Nome do pupilo</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="off" placeholder="Um nome curto" />
            </label>
            <fieldset className={styles.field}>
              <legend>Cor</legend>
              <div className={styles.swatches}>
                {COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={styles.swatch}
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
          </>
        )}

        {step === 2 && (
          <div className={styles.field}>
            <label htmlFor="topic">Assunto</label>
            <input
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              maxLength={80}
              autoComplete="off"
              placeholder="Um assunto que você estuda"
            />
            <div className={styles.chips}>
              {suggestedTopics(preferences.areas).map((t) => (
                <button key={t} type="button" className={styles.chip} onClick={() => setTopic(t)}>
                  {t}
                </button>
              ))}
            </div>
            {refused ? (
              <p className="small" role="alert">
                Escolha outro assunto para o seu pupilo.
              </p>
            ) : (
              <p className="muted small">Escolha algo que caiba em uma conversa. Um capítulo funciona melhor do que uma matéria inteira.</p>
            )}
          </div>
        )}

        {step === 3 && (
          <fieldset className={styles.field}>
            <legend>O que ele já sabe?</legend>
            <p className="muted small">
              {name.trim()} só sabe o que você escrever. Do zero, o caderno começa em branco. Se preferir, escreva agora algumas frases e elas entram no caderno
              como fatos seus.
            </p>
            <div className={styles.options}>
              <label>
                <input type="radio" name="start" checked={!knows} onChange={() => setKnows(false)} />
                <span>
                  <b>Começar do zero</b> <em>Recomendado</em>
                  <small>O caderno começa em branco e você ensina tudo na conversa.</small>
                </span>
              </label>
              <label>
                <input type="radio" name="start" checked={knows} onChange={() => setKnows(true)} />
                <span>
                  <b>Já sabe um pouco</b>
                  <small>Você escreve o que {name.trim()} já sabe antes da primeira aula.</small>
                </span>
              </label>
            </div>
            {knows && (
              <label className={styles.field}>
                <span>O que {name.trim()} já sabe</span>
                <textarea
                  value={prior}
                  onChange={(e) => setPrior(e.target.value)}
                  rows={4}
                  maxLength={1000}
                  placeholder="Uma frase por linha, com as suas palavras"
                />
              </label>
            )}
            {failed && (
              <p className={styles.failed} role="alert">
                Não deu para anotar agora. Tente de novo ou comece do zero.
              </p>
            )}
          </fieldset>
        )}

        <footer>
          <button type="button" className="quiet" onClick={() => (step > 1 ? setStep(step - 1) : dialog.current?.close())}>
            {step > 1 ? 'Voltar' : 'Cancelar'}
          </button>
          <button type="submit" className="primary" disabled={!ready || noting}>
            {step < STEPS ? 'Continuar' : noting ? 'Anotando…' : 'Criar pupilo'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
