'use client'

import Link from 'next/link'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import { linesFor } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { firstLesson, firstRunDetails, notedLine, notedTag, reteachFirstLesson } from '../../lib/firstRun'
import { useLocale, usePageTitle, useText } from '../../lib/i18n'
import { asksOwnWords, originOf } from '../../lib/origin'
import { reducedMotion } from '../../lib/preferences'
import { AREAS, type Area, COLORS, KNOWN, type Known, newPupil, type PupilColor, type PupilRecord, suggestedTopics, TOPICS } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { isObscene } from '../../lib/topic'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { WAKE_SECONDS } from '../pupil/reactions'
import { useVoice } from '../room/useVoice'
import create from '../shelf/CreatePupil.module.css'
import { Pill } from '../shell/Pill'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { IconButton } from '../ui/IconButton'
import { Notice } from '../ui/Notice'
import { Swatch } from '../ui/Swatch'
import { OriginMark } from '../voice/OriginMark'
import styles from './FirstRun.module.css'

const STEPS = ['welcome', 'name', 'topic', 'fact', 'noted', 'next'] as const
type Step = (typeof STEPS)[number]

const TEXT = {
  pt: {
    short: { languages: 'Linguagens', math: 'Matemática', nature: 'Natureza', humanities: 'Humanas' } as Record<Area, string>,
    teamExam: 'Na 1ª rodada, a prova é igual para todo mundo: 6 perguntas escritas pela equipe do Pupilo. Depois, as perguntas são escritas por IA.',
    modelExam: 'As perguntas deste assunto são escritas por IA na hora e mudam de uma pessoa para outra.',
    askName: 'Oi! Acabei de abrir os olhos e ainda não tenho nome. Como você quer me chamar?',
    askTopic: (name: string) => `Prazer, eu sou ${name}. O que você vai me ensinar?`,
    noting: 'Anotando…',
    askFact: (subject: string) => `Me conta a primeira coisa sobre ${subject}.`,
    retry: 'Tentar de novo',
    teach: 'Ensinar',
    start: 'Começar',
    keepGoing: 'Continuar a aula',
    next: 'Continuar',
    back: 'Voltar',
    step: (at: number, of: number) => `Passo ${at} de ${of}`,
    blank: 'Este é um caderno em branco.',
    intro1: 'Você ensina um assunto com as suas palavras. O pupilo anota e só sabe o que você explicou.',
    intro2: 'Depois, três especialistas fazem 6 perguntas a ele. O que ele não souber volta para você.',
    intro3: 'Ele não corrige você: se você ensinar algo errado, ele anota do mesmo jeito.',
    pupilName: 'Nome do pupilo',
    namePlaceholder: 'Um nome curto',
    color: 'Cor',
    topic: 'Assunto',
    areas: 'Áreas dos assuntos sugeridos',
    topicPlaceholder: 'Um assunto que você estuda',
    refused: 'Escolha outro assunto para o seu pupilo.',
    topicHint: 'Escolha algo que caiba em uma conversa. Um capítulo funciona melhor do que uma matéria inteira.',
    known: (subject: string) => `Quanto você já sabe sobre ${subject}?`,
    optional: 'Opcional',
    firstFact: (name: string) => `O que ${name} vai aprender primeiro`,
    factHint: 'Com as suas palavras. Uma frase basta.',
    stopListening: 'Parar de ouvir',
    micOn: 'Ligando o microfone…',
    talk: 'Toque e fale',
    failed: 'Não deu para anotar agora. O seu texto continua aqui.',
    later: 'Enviar depois',
    notebook: (name: string) => `Caderno de ${name} · Fatos`,
    examiners: (name: string) => `Três especialistas vão testar ${name}.`,
    examinersHint: 'Ele responde só com o que está no caderno. O que ele não souber volta para você como dúvida.',
    footnote: 'O pupilo é uma inteligência artificial. Sem cadastro. Fica neste navegador.',
    about: 'Como funciona',
    settings: 'Ajustes',
    privacy: 'Privacidade',
  },
  en: {
    short: { languages: 'Languages', math: 'Math', nature: 'Nature', humanities: 'Humanities' } as Record<Area, string>,
    teamExam: 'In round 1, the exam is the same for everyone: 6 questions written by the Pupilo team. After that, the questions are written by AI.',
    modelExam: 'The questions on this topic are written by AI on the spot and change from one person to the next.',
    askName: "Hi! I just opened my eyes and I don't have a name yet. What do you want to call me?",
    askTopic: (name: string) => `Nice to meet you, I'm ${name}. What are you going to teach me?`,
    noting: 'Taking notes…',
    askFact: (subject: string) => `Tell me the first thing about ${subject}.`,
    retry: 'Try again',
    teach: 'Teach',
    start: 'Start',
    keepGoing: 'Continue the lesson',
    next: 'Continue',
    back: 'Back',
    step: (at: number, of: number) => `Step ${at} of ${of}`,
    blank: 'This is a blank notebook.',
    intro1: 'You teach a topic in your own words. The pupil takes notes and knows only what you explained.',
    intro2: "Then three experts ask it 6 questions. Whatever it doesn't know comes back to you.",
    intro3: "It doesn't correct you: if you teach something wrong, it writes it down just the same.",
    pupilName: "Pupil's name",
    namePlaceholder: 'A short name',
    color: 'Color',
    topic: 'Topic',
    areas: 'Areas of the suggested topics',
    topicPlaceholder: 'A topic you are studying',
    refused: 'Choose another topic for your pupil.',
    topicHint: 'Choose something that fits in one conversation. A chapter works better than a whole subject.',
    known: (subject: string) => `How much do you already know about ${subject}?`,
    optional: 'Optional',
    firstFact: (name: string) => `What ${name} will learn first`,
    factHint: 'In your own words. One sentence is enough.',
    stopListening: 'Stop listening',
    micOn: 'Turning on the microphone…',
    talk: 'Tap and talk',
    failed: "Couldn't take notes right now. Your text is still here.",
    later: 'Send later',
    notebook: (name: string) => `${name}'s notebook · Facts`,
    examiners: (name: string) => `Three experts will test ${name}.`,
    examinersHint: "It answers only with what is in the notebook. Whatever it doesn't know comes back to you as a question.",
    footnote: 'The pupil is an artificial intelligence. No sign-up. It stays in this browser.',
    about: 'How it works',
    settings: 'Settings',
    privacy: 'Privacy',
  },
}

/** Whether a topic gets the hand-written exam in its first round, by the rule the answer-key route uses. */
const teamWrites = (topic: string) => TOPICS.some((t) => t.toLowerCase() === topic.toLowerCase().replace(/[?.!\s]+$/, ''))

const MIC = 'M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3'

/**
 * The first run, shown in place of the empty shelf: a welcome that says what the user will do, the pupil's name and
 * colour, its topic (with the study areas as filters), the first fact taught, the notebook with that fact, and what
 * the examiners will do. The pupil is saved before the notebook preview appears.
 */
export function FirstRun({ begin, start }: { begin: () => void; start: (id: string) => void }) {
  const root = useRef<HTMLFormElement>(null)
  const pupil = useRef<PupilHandle>(null)
  const before = useRef('')
  const [step, setStep] = useState<Step>('welcome')
  const [preferences, set] = usePreferences()
  const [pupils, update] = usePupils()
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
  const [saved, setSaved] = useState<PupilRecord | null>(null)
  const voice = useVoice((text) => {
    setDraft(before.current ? `${before.current} ${text}` : text)
    setSpoken(true)
  })

  const locale = useLocale()
  const t = useText(TEXT)
  usePageTitle(t.blank)
  const lines = linesFor(locale)
  const examLine = (topic: string) => (teamWrites(topic) ? t.teamExam : t.modelExam)
  const at = STEPS.indexOf(step)
  const topics = suggestedTopics(preferences.areas, locale)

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

  const stored = pupils?.find((p) => p.id === saved?.id)
  const preview = stored ?? saved
  const facts = preview ? preview.notebook.filter((f) => preview.context?.facts.includes(f.n)) : []
  const pupilName = name.trim()
  const subject = topic.trim()
  const refused = isObscene(subject)
  const bubbles: Partial<Record<Step, string>> = {
    name: t.askName,
    topic: t.askTopic(pupilName),
    fact: noting ? t.noting : ownWords ? lines.OWN_WORDS : lost ? lines.DIDNT_GET[0] : t.askFact(subject),
    noted: notedLine(facts.length, locale),
  }
  const bubble = step === 'name' && !spoke ? undefined : bubbles[step]

  function go(next: Step) {
    setStep(next)
    setFailed(false)
  }

  const fresh = (id: string = crypto.randomUUID()) => ({ ...newPupil(id, pupilName, subject, color), ...(known && { known }) })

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
      const revised = { ...firstLesson(fresh(saved?.id), message, notebook, how, saved?.days?.[0], locale), ...(reexplained && { ownWords: 1 }) }
      update((all) => {
        if (!saved) return [...all, revised]
        const current = all.find((p) => p.id === saved.id)
        if (!current) throw new Error('Pupil was deleted')
        const record = reteachFirstLesson(current, saved, revised, locale)
        return all.map((p) => (p.id === record.id ? record : p))
      })
      setSaved(revised)
      setStep('noted')
      pupil.current?.play(['fact.added'])
      voice.speak(notedLine(notebook.length, locale))
    } catch {
      setFailed(true)
      pupil.current?.play(['request.failed', 'rest'])
    } finally {
      setNoting(false)
    }
  }

  /** Open the lesson with the draft in the field and retain any first fact already saved. */
  function later() {
    const text = draft.trim().replace(/\s+/g, ' ')
    const unsent = { text, pasted: Math.min(pasted, text.length), spoken }
    const form = fresh(stored?.id)
    update((all) =>
      stored && saved ? all.map((p) => (p.id === stored.id ? { ...p, ...firstRunDetails(p, saved, form), unsent } : p)) : [...all, { ...form, unsent }],
    )
    start(form.id)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (step === 'name' && !pupilName) return
    if (step === 'topic' && (!subject || refused)) return
    if (step === 'fact') return void teach()
    if (step === 'welcome') begin()
    if (step === 'name') pupil.current?.play(['pupil.named', 'question.asked'])
    if (step !== 'next') return go(STEPS[at + 1])
    if (stored) start(stored.id)
    else {
      setSaved(null)
      go('fact')
    }
  }

  const ready = step === 'name' ? pupilName : step === 'topic' ? subject && !refused : step === 'fact' ? draft.trim() && !noting : true
  const teachLabel = noting ? t.noting : failed ? t.retry : t.teach
  const action = { welcome: t.start, fact: teachLabel, next: t.keepGoing }[step as string] ?? t.next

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
          <IconButton shape="round" className={styles.back} label={t.back} disabled={noting} onClick={() => go(STEPS[at - 1])}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </IconButton>
          <div
            className={styles.progress}
            style={{ gridTemplateColumns: `repeat(${STEPS.length - 1}, 1fr)` }}
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={STEPS.length - 1}
            aria-valuenow={at}
            aria-label={t.step(at, STEPS.length - 1)}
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
                  {notedTag(facts, locale)}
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
            <h1 id="run-title">{t.blank}</h1>
            <p>{t.intro1}</p>
            <p>{t.intro2}</p>
            <p className="muted">{t.intro3}</p>
          </div>
        )}

        {step === 'name' && (
          <div className={styles.fields}>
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
              <div className={create.swatches}>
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
          </div>
        )}

        {step === 'topic' && (
          <div className={styles.fields}>
            <div className={styles.field}>
              <label htmlFor="topic">{t.topic}</label>
              <fieldset className={styles.areas}>
                <legend className="visually-hidden">{t.areas}</legend>
                {AREAS.map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    aria-pressed={preferences.areas.includes(a.value)}
                    onClick={() =>
                      set({ areas: preferences.areas.includes(a.value) ? preferences.areas.filter((x) => x !== a.value) : [...preferences.areas, a.value] })
                    }
                  >
                    {t.short[a.value]}
                  </button>
                ))}
              </fieldset>
              <div className={styles.options}>
                {topics.map((s) => (
                  <button key={s} type="button" aria-pressed={topic === s} onClick={() => setTopic(s)}>
                    {s}
                    {topic === s && <span className="muted small">{examLine(s)}</span>}
                  </button>
                ))}
              </div>
              <input
                id="topic"
                value={topics.includes(topic) ? '' : topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={80}
                autoComplete="off"
                placeholder={t.topicPlaceholder}
              />
              {refused ? (
                <Notice className="small">{t.refused}</Notice>
              ) : (
                <p className="muted small" aria-live="polite">
                  {subject && !topics.includes(topic) ? examLine(subject) : t.topicHint}
                </p>
              )}
            </div>
            {subject && !refused && (
              <fieldset className={styles.field}>
                <legend>
                  {t.known(subject)} <span className="muted">{t.optional}</span>
                </legend>
                <div className={styles.options}>
                  {KNOWN.map((k) => (
                    <button key={k.value} type="button" aria-pressed={known === k.value} onClick={() => setKnown(known === k.value ? null : k.value)}>
                      {locale === 'pt' ? k.label : k.en}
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
              <Field
                multiline
                hideLabel
                label={t.firstFact(pupilName)}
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
                aria-describedby="say-hint"
              />
            </div>
            <p id="say-hint" className="muted small">
              {t.factHint}
            </p>
            {voice.canListen && (
              <Button
                variant="quiet"
                className={styles.speak}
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
                {voice.listening ? (voice.hearing ? t.stopListening : t.micOn) : t.talk}
              </Button>
            )}
            {failed && (
              <div className={styles.failed} role="alert">
                <p>{t.failed}</p>
                <Button variant="quiet" onClick={later}>
                  {t.later}
                </Button>
              </div>
            )}
          </div>
        )}

        {((step === 'fact' && noting) || step === 'noted') && (
          <section className={styles.page} aria-labelledby="run-title" data-waiting={noting || undefined} tabIndex={noting ? -1 : undefined}>
            <h1 id="run-title">{t.notebook(pupilName)}</h1>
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
                      {f.text} {f.how && <OriginMark how={f.how} />}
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
            <h1 id="run-title">{t.examiners(pupilName)}</h1>
            <p className="muted">{t.examinersHint}</p>
          </div>
        )}
      </div>

      <footer className={styles.foot}>
        <Button type="submit" variant="primary" disabled={!ready}>
          {action}
        </Button>
        {step === 'welcome' && (
          <>
            <p className="muted small">{t.footnote}</p>
            <nav className={`small ${styles.links}`}>
              <Link href="/about">{t.about}</Link>
              <Link href="/settings">{t.settings}</Link>
              <Link href="/settings/privacy">{t.privacy}</Link>
            </nav>
          </>
        )}
      </footer>
    </form>
  )
}
