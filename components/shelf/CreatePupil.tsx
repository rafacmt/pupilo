'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import type { Fact } from '../../lib/core/notebook'
import { useLocale, useText } from '../../lib/i18n'
import { COLORS, newPupil, type PupilColor, type PupilRecord, suggestedTopics } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { isObscene } from '../../lib/topic'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Field } from '../ui/Field'
import { IconButton } from '../ui/IconButton'
import { Notice } from '../ui/Notice'
import { Swatch } from '../ui/Swatch'
import styles from './CreatePupil.module.css'

const BLANK = { facts: 0, guesses: 0, doubts: 0, exam: null }
const STEPS = 3

const TEXT = {
  pt: {
    askName: 'Oi! Eu ainda não tenho nome. Como você quer me chamar?',
    askTopic: (name: string) => `Prazer, eu sou ${name}. O que você vai me ensinar?`,
    askStart: (topic: string) => `Eu começo do zero ou você já quer me contar um pouco de ${topic}?`,
    title: 'Novo pupilo',
    step: (n: number, of: number) => `Passo ${n} de ${of}`,
    close: 'Fechar',
    pupilName: 'Nome do pupilo',
    namePlaceholder: 'Um nome curto',
    color: 'Cor',
    topic: 'Assunto',
    topicPlaceholder: 'Um assunto que você estuda',
    refused: 'Escolha outro assunto para o seu pupilo.',
    topicHint: 'Escolha algo que caiba em uma conversa. Um capítulo funciona melhor do que uma matéria inteira.',
    knows: 'O que ele já sabe?',
    blank: 'Começar do zero',
    recommended: 'Recomendado',
    blankHint: 'O caderno começa em branco.',
    some: 'Já sabe um pouco',
    someHint: (name: string) => `Você escreve o que ${name} já sabe antes da primeira aula.`,
    prior: (name: string) => `O que ${name} já sabe`,
    priorPlaceholder: 'Uma frase por linha, com as suas palavras',
    failed: 'Não deu para anotar agora. Tente de novo ou comece do zero.',
    back: 'Voltar',
    cancel: 'Cancelar',
    next: 'Continuar',
    noting: 'Anotando…',
    create: 'Criar pupilo',
  },
  en: {
    askName: "Hi! I don't have a name yet. What do you want to call me?",
    askTopic: (name: string) => `Nice to meet you, I'm ${name}. What are you going to teach me?`,
    askStart: (topic: string) => `Do I start from zero, or do you want to tell me a bit about ${topic} now?`,
    title: 'New pupil',
    step: (n: number, of: number) => `Step ${n} of ${of}`,
    close: 'Close',
    pupilName: "Pupil's name",
    namePlaceholder: 'A short name',
    color: 'Color',
    topic: 'Topic',
    topicPlaceholder: 'A topic you are studying',
    refused: 'Choose another topic for your pupil.',
    topicHint: 'Choose something that fits in one conversation. A chapter works better than a whole subject.',
    knows: 'What does it already know?',
    blank: 'Start from zero',
    recommended: 'Recommended',
    blankHint: 'The notebook starts blank.',
    some: 'Knows a little',
    someHint: (name: string) => `You write down what ${name} already knows before the first lesson.`,
    prior: (name: string) => `What ${name} already knows`,
    priorPlaceholder: 'One sentence per line, in your own words',
    failed: "Couldn't take notes right now. Try again or start from zero.",
    back: 'Back',
    cancel: 'Cancel',
    next: 'Continue',
    noting: 'Taking notes…',
    create: 'Create pupil',
  },
}

/**
 * The modal that creates a pupil in three steps, the pupil asking in a bubble: its name and cover colour, its
 * topic, and whether it starts from nothing or already knows something the user writes down now. Texts are the
 * branding drafts. What the user writes goes through the note step and becomes the user's own facts.
 */
export function CreatePupil({ close, create }: { close: () => void; create: (pupil: PupilRecord) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pupil = useRef<PupilHandle>(null)
  const request = useRef<AbortController | null>(null)
  const [step, setStep] = useState(1)
  const [preferences] = usePreferences()
  const locale = useLocale()
  const t = useText(TEXT)
  const [name, setName] = useState('')
  const [topic, setTopic] = useState('')
  const [color, setColor] = useState<PupilColor>(COLORS[0].name)
  const [cover, setCover] = useState('')
  const [knows, setKnows] = useState(false)
  const [prior, setPrior] = useState('')
  const [noting, setNoting] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
    return () => request.current?.abort()
  }, [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new step puts the cursor in its field
  useEffect(() => dialog.current?.querySelector<HTMLElement>('input:not([type=radio]), textarea')?.focus(), [step])
  useEffect(() => setCover(coverColor(color)), [color])

  const refused = isObscene(topic.trim())
  const ready = [name.trim(), topic.trim() && !refused, !knows || prior.trim()][step - 1]
  const bubble = [t.askName, t.askTopic(name.trim()), t.askStart(topic.trim())][step - 1]

  function finish(record: PupilRecord) {
    dialog.current?.close()
    create(record)
  }

  function back() {
    request.current?.abort()
    request.current = null
    setNoting(false)
    if (step > 1) setStep(step - 1)
    else dialog.current?.close()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready || !dialog.current?.open || request.current) return
    if (step < STEPS) {
      setStep(step + 1)
      pupil.current?.play(['question.asked'])
      return
    }
    const fresh = newPupil(crypto.randomUUID(), name.trim(), topic.trim(), color)
    if (!knows) return finish(fresh)
    const controller = new AbortController()
    request.current = controller
    setNoting(true)
    setFailed(false)
    try {
      const text = prior
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => (/[.!?]$/.test(l) ? l : `${l}.`))
        .join(' ')
      const { notebook } = await post<{ notebook: Fact[] }>('notes', { topic: fresh.topic, text }, controller.signal)
      if (!controller.signal.aborted && dialog.current?.open) finish({ ...fresh, notebook })
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      if (request.current === controller) {
        request.current = null
        setNoting(false)
      }
    }
  }

  return (
    <Dialog ref={dialog} className={styles.dialog} labelledBy="create-title" onClose={close}>
      <form className={styles.sheet} onSubmit={submit}>
        <header>
          <div>
            <h2 id="create-title">{t.title}</h2>
            <p className="muted small">{t.step(step, STEPS)}</p>
          </div>
          <IconButton shape="close" label={t.close} onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </IconButton>
        </header>
        <div className={styles.progress} role="progressbar" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step} aria-label={t.step(step, STEPS)}>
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
            <div className={styles.field}>
              <Field
                label={t.pupilName}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={16}
                autoComplete="off"
                placeholder={t.namePlaceholder}
              />
            </div>
            <fieldset className={styles.field}>
              <legend>{t.color}</legend>
              <div className={styles.swatches}>
                {COLORS.map((c) => (
                  <Swatch
                    key={c.name}
                    variant="cover"
                    name="color"
                    color={`var(--pupil-${c.name})`}
                    label={locale === 'pt' ? c.label : c.en}
                    checked={color === c.name}
                    onChange={() => {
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
            <Field
              label={t.topic}
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              maxLength={80}
              autoComplete="off"
              placeholder={t.topicPlaceholder}
            />
            <div className={styles.chips}>
              {suggestedTopics(preferences.areas, locale).map((s) => (
                <button key={s} type="button" className={styles.chip} onClick={() => setTopic(s)}>
                  {s}
                </button>
              ))}
            </div>
            {refused ? <Notice className="small">{t.refused}</Notice> : <p className="muted small">{t.topicHint}</p>}
          </div>
        )}

        {step === 3 && (
          <fieldset className={styles.field} disabled={noting}>
            <legend>{t.knows}</legend>
            <div className={styles.options}>
              <label>
                <input type="radio" name="start" checked={!knows} onChange={() => setKnows(false)} />
                <span>
                  <b>{t.blank}</b> <em>{t.recommended}</em>
                  <small>{t.blankHint}</small>
                </span>
              </label>
              <label>
                <input type="radio" name="start" checked={knows} onChange={() => setKnows(true)} />
                <span>
                  <b>{t.some}</b>
                  <small>{t.someHint(name.trim())}</small>
                </span>
              </label>
            </div>
            {knows && (
              <label className={styles.field}>
                <span>{t.prior(name.trim())}</span>
                <textarea value={prior} onChange={(e) => setPrior(e.target.value)} rows={4} maxLength={1000} placeholder={t.priorPlaceholder} />
              </label>
            )}
            {failed && <Notice className={styles.failed}>{t.failed}</Notice>}
          </fieldset>
        )}

        <footer>
          <Button variant="quiet" onClick={back}>
            {step > 1 ? t.back : t.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={!ready || noting}>
            {step < STEPS ? t.next : noting ? t.noting : t.create}
          </Button>
        </footer>
      </form>
    </Dialog>
  )
}
