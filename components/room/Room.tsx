'use client'

import { type FormEvent, useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { newlyEarned, type Progress, progressOf, sealsOf, titleOf } from '../../lib/achievements'
import { post, stream } from '../../lib/api'
import { type AchievementId, award, wornBy } from '../../lib/badges'
import { type PupilEvent, stepEvent } from '../../lib/core/events'
import { examinerName, toneOf } from '../../lib/core/examiners'
import { type Line, linesFor, spoken } from '../../lib/core/lines'
import type { Locale } from '../../lib/core/locale'
import type { Box } from '../../lib/core/look'
import type { Move } from '../../lib/core/moves'
import { type Fact, taught } from '../../lib/core/notebook'
import { isReaction } from '../../lib/core/vocabulary'
import { returningDoubts, returningLine, usedFacts } from '../../lib/doubts'
import { crop, type Stroke, WHAT_IS_THIS } from '../../lib/drawing'
import { withContext } from '../../lib/firstRun'
import { useLocale } from '../../lib/i18n'
import { levelOf, type Mission, missionLine, missionOf } from '../../lib/levels'
import { asksOwnWords, copiesSource, marked, originOf } from '../../lib/origin'
import { reducedMotion } from '../../lib/preferences'
import { type ExamQuestion, lastPupilTurn, localDay, type Message, type PupilRecord, sectionsOf, taughtAt, withDay } from '../../lib/pupils'
import { muteSounds, play } from '../../lib/sounds'
import { useBadges, usePreferences, usePupils } from '../../lib/storage'
import { withStep } from '../../lib/trail'
import { visitQuestion } from '../../lib/visit'
import { AchievementMoment } from '../achievements/AchievementMoment'
import { MissionCard } from '../achievements/MissionCard'
import type { Tier } from '../achievements/seal'
import { DoubtCard } from '../exam/DoubtCard'
import { ExamCard, type ExamPage } from '../exam/ExamCard'
import { QuestionCard, type Verdict } from '../exam/QuestionCard'
import { StepTrail } from '../exam/StepTrail'
import { Icon } from '../icons'
import { summarise } from '../insights/summary'
import { SettingsCard } from '../onboarding/SettingsCard'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { Pill } from '../shell/Pill'
import { Drawing, DrawingImage } from './Drawing'
import { examLine, examLog, type LogItem } from './examLog'
import { Notebook } from './Notebook'
import { PupilMenu } from './PupilMenu'
import styles from './Room.module.css'
import { SourceSearch } from './SourceSearch'
import { TeachWays } from './TeachWays'
import { askOne, examAnswer, isReview, QUESTIONS, useExam } from './useExam'
import { useIdle } from './useIdle'
import { useVoice } from './useVoice'

type TurnReply = { notebook: Fact[]; added: number[]; move: Move | null; lines: Line[]; events: PupilEvent[]; look: Box | null }

const TEXT = {
  pt: {
    you: 'Você',
    system: 'Sistema',
    examStatus: {
      started: (name: string) => `O teste começou. Os especialistas estão perguntando para ${name}.`,
      answering: (name: string) => `${name} está respondendo as perguntas do teste.`,
      checking: () => 'Verificando o resultado do teste…',
      done: () => 'Teste concluído. Resultado a seguir.',
      stopped: () => 'O teste parou porque os especialistas não responderam. O que já foi respondido ficou salvo.',
    },
    retryExam: 'Tentar de novo',
    noted: 'Anotado no caderno',
    guess: 'palpite',
    fact: 'fato',
    hello: (name: string) => `Oi! Eu sou ${name}.`,
    expert: (topic: string) => `Quero virar especialista em ${topic}.`,
    more: 'Tudo o que eu sei veio de você. Me ensina mais?',
    nothing: 'Ainda não sei nada. Me ensina?',
    explain: 'Explicar',
    findSources: 'Buscar fontes',
    skip: 'Pular',
    visit: (examiner: string) => `Visita · ${examiner} passou para perguntar. Sem nota.`,
    again: (examiner: string) => `Dúvida anterior · ${examiner} perguntou de novo`,
    learned: 'Agora eu soube responder. Obrigado por me ensinar!',
    notYet: 'Ainda não sei responder isso. Me explica de outro jeito?',
    teach: 'Ensinar',
    answer: 'Responder',
    test: 'Testar',
    archived: (name: string) => `${name} está arquivado. Desarquive para voltar a ensinar, testar e responder dúvidas.`,
    unarchive: 'Desarquivar',
    seeDoubt: 'Ver dúvida',
    said: (n: number) => `Você disse ${n}.`,
    round: (round: number, review?: boolean) => (review ? `Repetição da rodada ${round}` : `Rodada ${round}`),
    hear: (name: string) => `Ouvir a voz de ${name}`,
    silence: (name: string) => `Silenciar ${name}`,
    notebook: (n: number) => `Caderno, ${n} ${n === 1 ? 'anotação' : 'anotações'}`,
    notebookTitle: 'Caderno',
    yourDrawing: 'Seu desenho',
    partOfDrawing: 'Parte do seu desenho',
    viewOriginal: 'Ver no desenho original',
    replyingToPart: 'Respondendo sobre esta parte',
    stopReplyingToPart: 'Parar de responder sobre esta parte',
    thinking: 'Pensando no que dizer',
    reading: 'Lendo o que você escreveu',
    notSent: 'Não deu para enviar.',
    backInField: 'Sua mensagem voltou para o campo.',
    tryAgain: 'Tente de novo.',
    sendAgain: 'Mandar de novo',
    sources: 'Fontes',
    readSource: (topic: string) => `Quer ler uma fonte sobre ${topic} antes de continuar?`,
    readLine: 'Você lê e depois explica com as suas palavras.',
    notNow: 'Agora não',
    search: 'Buscar',
    nextStep: 'Próximo passo',
    nextExam: 'Próxima prova',
    newQuestions: (name: string) => `Os especialistas têm 6 perguntas novas para ${name}.`,
    start: (round: number) => `Começar a rodada ${round}`,
    repeat: (round: number) => `Repetir a rodada ${round}`,
    repeatLine: 'As mesmas 6 perguntas. Não conta para o nível.',
    before: 'Antes de começar',
    preparing: 'Preparando a prova…',
    predict: (name: string) => `Quantas das 6 perguntas você acha que ${name} vai acertar?`,
    of6: (n: number) => `${n} de 6`,
    inExam: (name: string) => `${name} está fazendo a prova. Você volta a ensinar no fim.`,
    hearing: 'Ouvindo…',
    starting: 'Ligando o microfone…',
    explainDrawing: (name: string) => `Explique o desenho para ${name}…`,
    ownWords: 'Explique com as suas palavras',
    teachSomething: (name: string) => `Ensine algo para ${name}…`,
    fieldOff: 'Campo de mensagem desativado durante a prova',
    yourMessage: 'Sua mensagem',
    attached: 'Desenho anexado',
    removeDrawing: 'Tirar o desenho',
    changeDrawing: 'Trocar o desenho',
    draw: 'Desenhar',
    send: 'Enviar',
    stopListening: 'Parar de ouvir',
    speak: 'Falar',
  },
  en: {
    you: 'You',
    system: 'System',
    examStatus: {
      started: (name: string) => `The test has started. The experts are asking ${name}.`,
      answering: (name: string) => `${name} is answering the test's questions.`,
      checking: () => 'Checking the test result…',
      done: () => 'Test finished. Result below.',
      stopped: () => "The test stopped because the examiners didn't answer. What was already answered is saved.",
    },
    retryExam: 'Try Again',
    noted: 'Noted in the notebook',
    guess: 'guess',
    fact: 'fact',
    hello: (name: string) => `Hi! I'm ${name}.`,
    expert: (topic: string) => `I want to become an expert in ${topic}.`,
    more: 'Everything I know came from you. Teach me more?',
    nothing: "I don't know anything yet. Will you teach me?",
    explain: 'Explain',
    findSources: 'Find sources',
    skip: 'Skip',
    visit: (examiner: string) => `Visit · ${examiner} stopped by to ask. Not graded.`,
    again: (examiner: string) => `Earlier question · ${examiner} asked again`,
    learned: 'Now I could answer. Thanks for teaching me!',
    notYet: "I still can't answer that. Can you explain it another way?",
    teach: 'Teach',
    answer: 'Answer',
    test: 'Test',
    archived: (name: string) => `${name} is archived. Unarchive to teach, test and answer doubts again.`,
    unarchive: 'Unarchive',
    seeDoubt: 'See question',
    said: (n: number) => `You said ${n}.`,
    round: (round: number, review?: boolean) => (review ? `Review of round ${round}` : `Round ${round}`),
    hear: (name: string) => `Hear ${name}'s voice`,
    silence: (name: string) => `Mute ${name}`,
    notebook: (n: number) => `Notebook, ${n} ${n === 1 ? 'note' : 'notes'}`,
    notebookTitle: 'Notebook',
    yourDrawing: 'Your drawing',
    partOfDrawing: 'Part of your drawing',
    viewOriginal: 'View in the original drawing',
    replyingToPart: 'Replying to this part',
    stopReplyingToPart: 'Stop replying to this part',
    thinking: 'Thinking of what to say',
    reading: 'Reading what you wrote',
    notSent: "Couldn't send.",
    backInField: 'Your message is back in the field.',
    tryAgain: 'Try again.',
    sendAgain: 'Send again',
    sources: 'Sources',
    readSource: (topic: string) => `Want to read a source about ${topic} before going on?`,
    readLine: 'You read it and then explain it in your own words.',
    notNow: 'Not now',
    search: 'Search',
    nextStep: 'Next step',
    nextExam: 'Next exam',
    newQuestions: (name: string) => `The experts have 6 new questions for ${name}.`,
    start: (round: number) => `Start round ${round}`,
    repeat: (round: number) => `Repeat round ${round}`,
    repeatLine: "The same 6 questions. Doesn't count toward the level.",
    before: 'Before you start',
    preparing: 'Preparing the exam…',
    predict: (name: string) => `How many of the 6 questions do you think ${name} will get right?`,
    of6: (n: number) => `${n} of 6`,
    inExam: (name: string) => `${name} is taking the exam. You can teach again at the end.`,
    hearing: 'Listening…',
    starting: 'Turning on the microphone…',
    explainDrawing: (name: string) => `Explain the drawing to ${name}…`,
    ownWords: 'Explain it in your own words',
    teachSomething: (name: string) => `Teach ${name} something…`,
    fieldOff: 'Message field turned off during the exam',
    yourMessage: 'Your message',
    attached: 'Attached drawing',
    removeDrawing: 'Remove the drawing',
    changeDrawing: 'Change the drawing',
    draw: 'Draw',
    send: 'Send',
    stopListening: 'Stop listening',
    speak: 'Speak',
  },
}
type Text = (typeof TEXT)['pt']

/** Whether this item of the conversation is a message from `from`, so two in a row read as one run of bubbles. */
const speaks = (item: LogItem | undefined, from: 'pupil' | 'me') => item?.kind === 'message' && item.message.from === from

const noted = (reply: TurnReply, t: Text): Message[] =>
  reply.added.length
    ? [
        {
          from: 'noted',
          text: `${t.noted} · ${reply.added.map((n) => `${reply.notebook.find((f) => f.n === n)?.from ? t.guess : t.fact} ${n}`).join(', ')}`,
        },
      ]
    : []

/** The reply as chat lines: an opening reaction in its own bubble, then the rest. */
function replyMessages(lines: Line[], locale: Locale): Message[] {
  const split = lines.length > 1 && isReaction(lines[0], locale)
  const parts = split ? [lines.slice(0, 1), lines.slice(1)] : [lines]
  return parts.map((part) => ({ from: 'pupil', text: spoken(part) }))
}

/** The rows a question card marks: the marked facts, or "Não sei", which is the last row. */
const markedRows = (q: Pick<ExamQuestion, 'alternatives' | 'marked'>) =>
  q.marked.length ? q.marked.map((n) => q.alternatives.findIndex((a) => a.fact === n)).filter((i) => i >= 0) : [q.alternatives.length]

const verdictOf = (q: ExamQuestion): Verdict => (q.ungraded ? 'none' : q.right ? 'right' : q.learned ? 'learned' : 'wrong')

/** The notebook sections an address can open, by the word in `?caderno=`. */
const SECTIONS: Record<string, string> = {
  fatos: 'facts',
  palpites: 'facts',
  fontes: 'facts',
  vocabulario: 'words',
  provas: 'exams',
  diploma: 'exams',
  mapa: 'map',
}

/** When each part of the first-visit introduction shows, in ms: the three lines of the greeting, then the message field. */
/** Every this many lesson turns the pupil shows it is tired, as Vini set it. */
const TIRED_EVERY = 30
// How long the pupil stays above the exam once it ends, so its face at the result is seen.
const RESULT_HOLD_MS = 2400

const INTRO = [1300, 1900, 2500, 3100]

const greeting = (p: PupilRecord, t: Text) => [t.hello(p.name), t.expert(p.topic), p.notebook.length ? t.more : t.nothing]

/** The classroom: a conversation with one pupil, its notebook in a drawer, and the exam. */
export function Room({ id, search }: { id: string; search: boolean }) {
  const [pupils, update] = usePupils()
  const [preferences, setPreferences] = usePreferences()
  const locale = useLocale()
  const t: Text = TEXT[locale]
  const lines = linesFor(locale)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [onStage, setOnStage] = useState(false)
  const [failed, setFailed] = useState<'turn' | 'retry' | null>(null)
  /** The notebook panel: closed, or open at a section, moving focus to it only when the user opened it. */
  const [reading, setReading] = useState<false | { section: string; focus: boolean }>(false)
  const [searching, setSearching] = useState(false)
  const [fresh, setFresh] = useState<number[]>([])
  const [keyboard, setKeyboard] = useState(false)
  const [trail, setTrail] = useState<string[]>([])
  const [doubt, setDoubt] = useState<number | null>(null)
  const [folded, setFolded] = useState(false)
  const [explained, setExplained] = useState<number | undefined>(undefined)
  const [explaining, setExplaining] = useState(false)
  const [query, setQuery] = useState<string | undefined>(undefined)
  const [pasted, setPasted] = useState(0)
  const [spokenDraft, setSpokenDraft] = useState(false)
  const [draftDrawing, setDraftDrawing] = useState<string | null>(null)
  const [drawingOpen, setDrawingOpen] = useState(false)
  const [sketch, setSketch] = useState<{ strokes: Stroke[]; base?: string | null }>({ strokes: [] })
  const [choosing, setChoosing] = useState(false)
  const [slots, setSlots] = useState<{ pupil: HTMLElement | null; actions: HTMLElement | null }>({ pupil: null, actions: null })
  // What the exam about to start changes on the pupil, merged onto the pupil as it is when the exam starts.
  const [starting, setStarting] = useState<Partial<PupilRecord> | null>(null)
  const examPrompt = useRef<HTMLElement>(null)
  const focusExamPrompt = useEffectEvent(() => {
    if (keyboard) examPrompt.current?.focus()
  })
  useEffect(() => {
    if (starting || choosing) focusExamPrompt()
  }, [starting, choosing])
  const before = useRef('')
  const voice = useVoice((text) => {
    setDraft(before.current ? `${before.current} ${text}` : text)
    setSpokenDraft(true)
  })
  const character = useRef<PupilHandle>(null)
  const lessonTurns = useRef(0)
  const exam = useExam((id, change) => update((all) => all.map((p) => (p.id === id ? change(p) : p))), character)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [shown, setShown] = useState(0)
  const pupil = pupils?.find((p) => p.id === id)
  const hasPupil = Boolean(pupil)
  const welcome = pupil?.chat.length === 0
  const introduced = shown === INTRO.length
  const save = (next: PupilRecord) => update((all) => all.map((p) => (p.id === next.id ? next : p)))
  const messages = pupil?.chat.length
  const offering = Boolean(search && pupil?.known === 'starting' && !pupil.offered && !pupil.sources?.length && !pupil.archived)

  useEffect(() => {
    if (!hasPupil) return
    if (!welcome || reducedMotion()) return setShown(INTRO.length)
    character.current?.play(['pupil.arrived'])
    const timers = INTRO.map((at, i) => setTimeout(() => setShown(i + 1), at))
    const skip = () => {
      for (const timer of timers) clearTimeout(timer)
      setShown(INTRO.length)
    }
    addEventListener('pointerdown', skip, { once: true })
    addEventListener('keydown', skip, { once: true })
    return () => {
      for (const timer of timers) clearTimeout(timer)
      removeEventListener('pointerdown', skip)
      removeEventListener('keydown', skip)
    }
  }, [hasPupil, welcome])

  useEffect(() => {
    const byKey = (e: KeyboardEvent) => ['Tab', 'Enter', ' '].includes(e.key) && setKeyboard(true)
    const byPointer = () => setKeyboard(false)
    addEventListener('keydown', byKey)
    addEventListener('pointerdown', byPointer)
    return () => {
      removeEventListener('keydown', byKey)
      removeEventListener('pointerdown', byPointer)
    }
  }, [])

  useEffect(() => {
    if (introduced && welcome) input.current?.focus()
  }, [introduced, welcome])

  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls to the newest message whenever one is added, the pupil starts thinking, or the field or the source offer below the conversation appears
  useEffect(() => toEnd(), [messages, busy, offering, introduced])

  // On a phone the lesson hides the menu bar, as a chat app does, and leaves the field at the bottom; the pupil's bar leads back to the shelf.
  useEffect(() => {
    document.documentElement.setAttribute('data-lesson-quiet', '')
    return () => document.documentElement.removeAttribute('data-lesson-quiet')
  }, [])

  // The pupil's header, drawn by the pupil frame around the lesson, holds the live pupil and the lesson's actions.
  useEffect(() => setSlots({ pupil: document.getElementById('lesson-pupil'), actions: document.getElementById('lesson-actions') }), [])
  // The pupil, its name and its topic in the bar open the notebook too, as a pointer shortcut; the notebook button stays the keyboard's way.
  useEffect(() => {
    // A poke or a drag on the big pupil, which sits inside the bar's slot, is the pupil's, not a click on the bar.
    const open = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('canvas, [data-poke]')) return
      setReading((now) => now || { section: 'facts', focus: true })
    }
    const places = [document.getElementById('lesson-pupil'), document.getElementById('lesson-who')]
    for (const place of places) place?.addEventListener('click', open)
    return () => {
      for (const place of places) place?.removeEventListener('click', open)
    }
  }, [])

  const pinned = useRef(true)

  // The pupil sits big at the top of the conversation, over a spacer that keeps its place and scrolls with the messages,
  // and is the bar's small pupil too: it lives in the bar's slot, laid out at the spacer's size. It has two places, never
  // one in between and never cut: on the spacer, or docked in the slot. Once its top nears the bar it stops there and
  // the scroll shrinks it from its top centre, as a large title shrinks; at about twice the slot's height it flies into
  // the slot with a light bounce, and scrolling back up brings it out shrunk and grows it.
  const spacer = useRef<HTMLDivElement>(null)
  const flight = useRef<HTMLDivElement>(null)
  // Where the pupil's top and the log's top are on screen with the log at the top, and the scroll its shrink takes.
  const edges = useRef({ pupil: 0, log: 0, range: 0 })
  const docked = useRef(false)
  const flying = useRef(0)
  const frame = useRef(0)
  const follow = () => {
    frame.current = 0
    const f = flight.current
    const box = log.current
    if (!f || !box) return
    const { pupil: top, log: edge, range } = edges.current
    // How far the scroll has gone since its top came within 6px of the bar's bottom edge. It docks at the end of the
    // shrink, or at once with reduced motion, and comes back 12px of scroll before that, so a scroll resting there does
    // not flicker it. A fling past the whole range docks it in the same frame.
    const still = reducedMotion()
    const past = box.scrollTop - (top - edge - 6)
    const end = still ? 0 : range
    const dock = docked.current ? past > end - 12 : past > end
    if (dock !== docked.current && f.dataset.ready !== undefined && !still) {
      f.dataset.flying = ''
      clearTimeout(flying.current)
      flying.current = window.setTimeout(() => delete f.dataset.flying, 450)
    }
    docked.current = dock
    f.toggleAttribute('data-docked', dock)
    f.style.setProperty('--collapse', dock ? '1' : '0')
    f.style.setProperty('--lift', dock ? '0px' : `${box.scrollTop - Math.max(0, past)}px`)
    f.style.setProperty('--shrink', still ? '0' : `${Math.min(1, Math.max(0, past) / Math.max(1, range))}`)
  }
  const toEnd = () => {
    const box = log.current
    if (box && box.scrollTop < box.scrollHeight - box.clientHeight - 1) box.scrollTo(0, box.scrollHeight)
  }
  const measure = () => {
    const s = spacer.current
    const f = flight.current
    const box = log.current
    const slot = f?.parentElement
    if (!s || !f || !box || !slot) return
    // As big as the welcome's pupil, its size or the room the log leaves it over the greeting, whichever is less.
    const style = getComputedStyle(box)
    const natural = Math.min(380, Math.max(220, innerHeight * 0.44))
    const greeting = s.nextElementSibling?.getBoundingClientRect().height ?? 0
    const room = box.clientHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom) - greeting - Number.parseFloat(style.rowGap)
    const size = `${Math.round(Math.max(96, Math.min(natural, room)))}px`
    if (s.style.height !== size) s.style.height = size
    // Eases to a new size only once it has one, so a page does not open with the pupil growing.
    requestAnimationFrame(() => {
      s.dataset.sized = ''
    })
    const a = s.getBoundingClientRect()
    const b = slot.getBoundingClientRect()
    const top = a.top + box.scrollTop - b.top
    // It shrinks to 80px high, about twice the slot, over as much scroll as it loses in height.
    const small = Math.min(1, 80 / a.height)
    edges.current = { pupil: b.top + top, log: box.getBoundingClientRect().top, range: a.height * (1 - small) }
    f.style.setProperty('--small', `${small}`)
    f.style.setProperty('--w', `${a.width}px`)
    f.style.setProperty('--h', `${a.height}px`)
    f.style.setProperty('--dx', `${a.left - b.left}px`)
    f.style.setProperty('--dy', `${top}px`)
    f.style.setProperty('--to', `${b.width / a.width}`)
    follow()
    f.dataset.ready = ''
  }
  // Measures again after every render, since anything above the log can move it.
  useLayoutEffect(() => {
    const s = spacer.current
    if (!s) return
    measure()
    const room = s.closest<HTMLElement>(`.${styles.room}`)
    const observer = new ResizeObserver(() => measure())
    observer.observe(s)
    if (room) observer.observe(room)
    room?.addEventListener('scroll', measure)
    return () => {
      observer.disconnect()
      room?.removeEventListener('scroll', measure)
    }
  })

  // The furthest down the log has been since the doubt card last folded: scrolling 24px back up from it folds the card.

  const lowest = useRef(0)
  // A card under the conversation, or a line that settles its height, changes the sizes after the scroll above ran,
  // so while the user has not scrolled up, keep the newest line in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: observes the lines again whenever one is added
  useEffect(() => {
    const box = log.current
    if (!box) return
    const keep = new ResizeObserver(() => pinned.current && toEnd())
    keep.observe(box)
    for (const line of box.children) keep.observe(line)
    return () => keep.disconnect()
  }, [hasPupil, messages])

  // An achievement is shown once, after the pupil's reply has finished and never during an exam. The diploma, this
  // pupil reaching the top level here, has its own sound in place of the achievement's.
  const seen = useRef<Progress[] | null>(null)
  const seenLevel = useRef<{ id: string; level: number } | null>(null)
  const [moment, setMoment] = useState<Progress[]>([])
  const settled = !busy && !exam.running

  // ⌘⇧Space, or Ctrl+Shift+Space, starts and stops the microphone as its button does, from anywhere in the lesson.
  useEffect(() => {
    const byKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !e.shiftKey || !(e.metaKey || e.ctrlKey) || !voice.canListen || !settled) return
      e.preventDefault()
      if (!voice.listening) before.current = draft.trim()
      voice.listen()
    }
    addEventListener('keydown', byKey)
    return () => removeEventListener('keydown', byKey)
  })
  // biome-ignore lint/correctness/useExhaustiveDependencies: `pupil` is read from `pupils`, which is a dependency
  useEffect(() => {
    if (!pupils) return
    const now = progressOf(pupils, locale)
    const level = pupil ? { id: pupil.id, level: levelOf(pupil) } : null
    if (!seen.current) seen.current = now
    if (seenLevel.current?.id !== level?.id) seenLevel.current = level
    if (!settled) return
    const fresh = newlyEarned(seen.current, now)
    const diploma = level?.level === 4 && (seenLevel.current?.level ?? 4) < 4
    seen.current = now
    seenLevel.current = level
    if (diploma) play('diploma')
    else if (fresh.length) play('earned')
    if (fresh.length) setMoment(fresh)
  }, [pupils, settled, locale])
  const nextMoment = useCallback(() => setMoment((shown) => shown.slice(1)), [])

  const firstDoubt = pupil?.failed?.findIndex((q) => !q.learned) ?? -1
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the room opens, so a skipped doubt stays closed
  useEffect(() => {
    if (hasPupil && firstDoubt >= 0) setDoubt(firstDoubt)
  }, [hasPupil])

  const misses = pupil?.failed ?? []
  const back = pupil ? returningDoubts(pupil) : null
  const open = doubt !== null && !exam.running && !pupil?.archived ? misses[doubt] : undefined
  const openQuestion = open?.question
  // On a phone a doubt card opens folded when it would leave the conversation under a third of the screen.
  useEffect(() => {
    if (!openQuestion || !log.current || !matchMedia('(max-width: 899px)').matches) return
    if (log.current.clientHeight < 0.3 * innerHeight) setFolded(true)
  }, [openQuestion])
  const findSource = (question: string) => {
    setQuery(question)
    setSearching(true)
  }
  const doubtActions = open
    ? [
        {
          label: t.explain,
          onSelect: () => {
            setFolded(true)
            input.current?.focus({ preventScroll: true })
            input.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
          },
        },
        ...(search ? [{ label: t.findSources, onSelect: () => findSource(open.question) }] : []),
        { label: t.skip, onSelect: () => next() },
      ]
    : []
  const next = () => {
    setExplained(undefined)
    setDoubt(doubt !== null && doubt + 1 < misses.length ? doubt + 1 : null)
  }

  // The panel opens beside the lesson from 1280px, and at the section an old page's address names (`?caderno=`).
  useEffect(() => {
    const asked = SECTIONS[new URLSearchParams(location.search).get('caderno') ?? '']
    if (asked || matchMedia('(min-width: 1280px)').matches) setReading({ section: asked ?? 'facts', focus: Boolean(asked) })
  }, [])

  const badges = useBadges()
  // The badges the user had when the lesson opened, so one earned here, in a lesson or an exam, is told once. It waits
  // for the request to end, since a turn's last save would drop a line written while it runs.
  const had = useRef<AchievementId[] | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the user's badges change and once a request ends
  useEffect(() => {
    if (!pupils || !settled) return
    const before = had.current
    had.current = badges
    if (!pupil || !before) return
    const { lines, wearing } = award(pupil, before, locale)
    if (!lines.length) return
    save({ ...pupil, wearing, chat: [...pupil.chat, ...lines.map((text) => ({ from: 'system' as const, text }))] })
    play('earned')
  }, [badges, settled])

  useEffect(() => character.current?.talk(voice.speaking), [voice.speaking])
  useEffect(() => {
    muteSounds(voice.muted)
    return () => muteSounds(false)
  }, [voice.muted])
  useIdle(character, !pupil || busy || exam.running || Boolean(failed))

  const unsent = pupil?.unsent
  // biome-ignore lint/correctness/useExhaustiveDependencies: the text goes back in the field once, when the pupil loads
  useEffect(() => {
    if (!unsent) return
    setDraft(unsent.text)
    setPasted(unsent.pasted)
    setSpokenDraft(unsent.spoken)
  }, [Boolean(unsent)])

  if (!pupil) return null

  const original = pupil.rewrite && pupil.chat[pupil.rewrite.source]
  const ownWords = original?.from === 'me' ? original.text : null
  const originalIndex = original?.from === 'me' && original.replyToDrawing !== undefined ? original.replyToDrawing : pupil.rewrite?.source
  const imageMessage = originalIndex !== undefined ? pupil.chat[originalIndex] : undefined
  const originalImage = imageMessage?.from === 'me' ? imageMessage.drawing : undefined
  const drawing = original?.from === 'me' ? (pupil.rewrite?.drawing === undefined ? originalImage : pupil.rewrite.drawing) : draftDrawing
  const selected = pupil.drawingQuestion === undefined ? undefined : pupil.chat[pupil.drawingQuestion]
  const drawingQuestion = selected?.from === 'pupil' && selected.drawingPart && selected.drawing ? selected : null
  const setDrawing = (next: string | null) => {
    if (pupil.rewrite) save({ ...pupil, rewrite: { ...pupil.rewrite, drawing: next }, ...(next && { drawingQuestion: undefined }) })
    else {
      setDraftDrawing(next)
      if (next && drawingQuestion) save({ ...pupil, drawingQuestion: undefined })
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    const message = draft.trim().replace(/\s+/g, ' ')
    if (!pupil || !message || busy) return
    const pastedPart = Math.min(pasted, message.length)
    const how = originOf(pastedPart, spokenDraft)
    const reusesDrawing = Boolean(drawing && drawing === originalImage)
    const drawingSource = reusesDrawing && originalIndex !== undefined ? originalIndex : pupil.chat.length
    const teacher: Message = {
      from: 'me',
      text: message,
      ...(drawing && !reusesDrawing && { drawing }),
      ...(reusesDrawing && { replyToDrawing: drawingSource }),
    }
    const asked: PupilRecord = {
      ...pupil,
      unsent: undefined,
      rewrite: undefined,
      drawingQuestion: undefined,
      chat: [...pupil.chat, teacher],
      ...(pupil.known === 'starting' && { offered: true }),
    }
    const ownWordsAsked = asksOwnWords(message, pastedPart, ownWords) || copiesSource(message, pupil.sources ?? [], ownWords)
    // Saved before the field is cleared: when the browser's storage is full the message and the drawing stay.
    try {
      save(
        ownWordsAsked
          ? {
              ...asked,
              drawingQuestion: pupil.drawingQuestion,
              rewrite: { source: pupil.chat.length },
              chat: [...asked.chat, { from: 'pupil', text: lines.OWN_WORDS }],
            }
          : asked,
      )
    } catch {
      setFailed('turn')
      character.current?.play(['request.failed', 'rest'])
      return
    }
    setDraft('')
    setPasted(0)
    setSpokenDraft(false)
    if (ownWordsAsked) {
      setDraftDrawing(null)
      voice.speak(lines.OWN_WORDS)
      return
    }
    setMoment([])
    const reexplained = ownWords !== null && message !== ownWords && how !== 'pasted'
    setDraftDrawing(null)
    setSketch({ strokes: [] })
    setFailed(null)
    setBusy(true)
    setExplaining(Boolean(open))
    character.current?.play(['turn.waiting'])
    setTrail([])
    let steps: string[] = []
    let shownNote = false
    try {
      const body = {
        topic: pupil.topic,
        notebook: pupil.notebook,
        message,
        last: lastPupilTurn(pupil.chat),
        turn: pupil.turn + 1,
        temperament: pupil.temperament,
        pending: pupil.pending,
        doubts: pupil.doubts,
        doubt: Boolean(open && pupil.sealed),
        ...(drawing && { drawing }),
        ...(drawingQuestion && !drawing && { drawingReply: drawingQuestion.drawingPart }),
      }
      const reply = await stream<TurnReply>('turn', body, (step) => {
        steps = withStep(steps, step, locale)
        setTrail(steps)
        if (step.kind === 'noted' && step.added.length) {
          shownNote = true
          save({ ...asked, notebook: marked(pupil.notebook, step.notebook, step.added, how) })
          setFresh(step.added)
          character.current?.play(['fact.added', 'turn.waiting'])
          play('noted')
        }
        const event = stepEvent(step)
        if (event) character.current?.play([event])
      })
      const asking = drawing && reply.look ? await crop(drawing, reply.look).catch(() => null) : null
      const taughtFact = reply.added.some((n) => !reply.notebook.find((f) => f.n === n)?.from)
      const attachAnswer = drawingQuestion && !drawing && (taughtFact || (reply.move !== null && reply.move !== 'self' && reply.move !== 'crossOut'))
      const chat: Message[] = [
        ...pupil.chat,
        attachAnswer ? { ...teacher, replyToDrawing: pupil.drawingQuestion } : teacher,
        ...noted(reply, t),
        ...replyMessages(reply.lines, locale),
      ]
      if (asking && reply.look)
        chat.push({ from: 'pupil', text: WHAT_IS_THIS[locale], drawing: asking, drawingPart: { source: drawingSource, box: reply.look } })
      const replied: PupilRecord = {
        ...asked,
        notebook: marked(pupil.notebook, reply.notebook, reply.added, how),
        pending: reply.lines.find((l) => l.guess)?.guess ?? null,
        turn: reply.move === null || reply.move === 'chat' ? pupil.turn : pupil.turn + 1,
        corrected: (pupil.corrected ?? 0) + reply.added.filter((n) => pupil.notebook.some((f) => f.n === n && !f.from)).length,
        taughtTurns: (pupil.taughtTurns ?? 0) + (taughtFact ? 1 : 0),
        days: taughtFact ? withDay(pupil.days, localDay()) : pupil.days,
        ownWords: (pupil.ownWords ?? 0) + (reexplained && taughtFact ? 1 : 0),
        untaught: (pupil.untaught ?? 0) + (reply.move === null && reply.lines.length === 1 && reply.lines[0].text === lines.DONT_KNOW ? 1 : 0),
        sourceRead: pupil.sourceRead === 'opened' && taughtFact ? 'taught' : pupil.sourceRead,
        chat,
        drawingQuestion: asking ? chat.length - 1 : undefined,
      }
      save(replied)
      voice.speak(asking ? `${spoken(reply.lines)} ${WHAT_IS_THIS[locale]}` : spoken(reply.lines))
      setFresh(reply.added)
      // An explained doubt steps aside: with a sealed exam it offers to be asked again, without one the next doubt comes.
      if (open && reply.added.length) {
        if (pupil.sealed) setExplained(reply.added[0])
        else next()
      }
      lessonTurns.current++
      const events = reply.events.filter((e) => !(shownNote && e === 'fact.added'))
      character.current?.play(lessonTurns.current % TIRED_EVERY ? events : [...events, 'pupil.tired'])
      const visiting = taughtFact && !open && introduced ? visitQuestion(replied, replied.taughtTurns ?? 0) : null
      if (visiting !== null) await visit(replied, visiting)
    } catch {
      save(pupil)
      setDraft(message)
      setPasted(pastedPart)
      setSpokenDraft(how === 'spoken')
      setDraftDrawing(drawing ?? null)
      setSketch(sketch)
      setFailed('turn')
      character.current?.play(['request.failed', 'rest'])
    } finally {
      setBusy(false)
      setExplaining(false)
    }
  }

  /**
   * An examiner visiting the lesson asks one question of the last exam that is still open. The card has no grade
   * and changes no score. When the pupil has nothing in the notebook for it, the doubt card opens at once.
   */
  async function visit(record: PupilRecord, index: number) {
    if (!record.sealed) return
    setTrail([])
    let steps: string[] = []
    try {
      const graded = await askOne(record.sealed, record, index, (step) => {
        steps = withStep(steps, step, locale)
        setTrail(steps)
      })
      save({
        ...record,
        drawingQuestion: undefined,
        visited: [...(record.visited ?? []), index],
        chat: [
          ...record.chat,
          { from: 'system', text: t.visit(examinerName(graded.examiner, locale)) },
          { from: 'question', question: { ...graded, index, answer: examAnswer(graded.answer, locale), ungraded: true } },
        ],
      })
      if (!graded.marked.length) {
        setFolded(false)
        setDoubt((record.failed ?? []).findIndex((q) => q.index === index))
      }
    } catch {}
  }

  async function testPupil(next: PupilRecord, predicted?: number) {
    setDoubt(null)
    setOnStage(true)
    const missed = await exam.run({ ...next, drawingQuestion: undefined }, predicted)
    if (missed === undefined) return
    setTimeout(() => setOnStage(false), RESULT_HOLD_MS)
    if (missed) {
      setFolded(false)
      setDoubt(0)
    }
  }

  /** Asks a doubt's question again after the user explained it. The exam's score does not change. */
  async function retry() {
    if (!pupil?.sealed || !open || doubt === null) return
    setBusy(true)
    character.current?.play(['turn.waiting'])
    try {
      const graded = await askOne(pupil.sealed, pupil, open.index, () => {})
      const learned = graded.right
      // The index repeats in every round, so the question's own text says which one this is.
      const mark = (q: ExamQuestion) => (q.index === open.index && q.question === open.question ? { ...q, learned } : q)
      save({
        ...pupil,
        drawingQuestion: undefined,
        failed: pupil.failed?.map(mark),
        doubts: learned ? pupil.doubts.filter((q) => q !== open.question) : pupil.doubts,
        chat: [
          ...pupil.chat.map((m) => (m.from === 'question' ? { ...m, question: mark(m.question) } : m)),
          { from: 'system', text: t.again(examinerName(open.examiner, locale)) },
          { from: 'question', question: { ...graded, index: open.index, answer: examAnswer(graded.answer, locale), right: false, learned } },
          { from: 'pupil', text: learned ? t.learned : t.notYet },
        ],
      })
      character.current?.play([learned ? 'exam.answer.right' : 'exam.answer.wrong'])
      if (learned) next()
      else setExplained(undefined)
    } catch {
      setFailed('retry')
      character.current?.play(['request.failed', 'rest'])
    } finally {
      setBusy(false)
    }
  }

  const counts = sectionsOf(pupil)
  const mission = missionOf(pupil)
  const missionAction: Partial<Record<Mission, { label: string; onSelect: () => void }>> = {
    'first-fact': { label: t.teach, onSelect: () => input.current?.focus() },
    'five-facts': { label: t.teach, onSelect: () => input.current?.focus() },
    'answer-why': { label: t.answer, onSelect: () => input.current?.focus() },
    'first-exam': { label: t.test, onSelect: () => setStarting({}) },
    'solve-doubt': {
      label: t.seeDoubt,
      onSelect: () => {
        setFolded(false)
        setDoubt(Math.max(0, firstDoubt))
      },
    },
  }
  const action = missionAction[mission]
  const regions = new Map<number, Box>()
  for (const m of pupil.chat) if (m.from === 'pupil' && m.drawingPart) regions.set(m.drawingPart.source, m.drawingPart.box)
  const log_ = examLog(pupil.chat, exam.running)
  const finished = log_.filter((i) => i.kind === 'exam' && i.result)
  const history = summarise([pupil]).pupils[0].history
  /** The muted line under an exam's score: the user's guess when there was one, else its round and the topic. */
  const resultLine = (item: LogItem, predicted?: number) => {
    if (predicted !== undefined) return t.said(predicted)
    const round = history[finished.indexOf(item)]
    if (!round?.round) return pupil.topic
    return `${t.round(round.round, round.review)} · ${pupil.topic}`
  }
  const running = exam.running ? log_.at(-1) : undefined
  /** How the exam that the system line at `at` opened went: the first result or exam line after it says. */
  const examStatus = (at: number): keyof typeof t.examStatus => {
    const next = pupil.chat.slice(at + 1).find((m) => m.from === 'result' || examLine(m))
    if (next?.from === 'result') return 'done'
    if (next || !running || running.kind !== 'exam') return 'stopped'
    if (running.questions.length === QUESTIONS) return 'checking'
    return running.questions.length || exam.live?.question ? 'answering' : 'started'
  }
  const lastOpening = pupil.chat.findLastIndex((m) => examLine(m) === 'started')
  const statusLine = (at: number, docked = false) => {
    const status = examStatus(at)
    return (
      <article key={at} id={docked ? undefined : `message-${at}`} className={styles.status} aria-label={t.system} aria-live={docked ? 'polite' : undefined}>
        <p>{t.examStatus[status](pupil.name)}</p>
        {status === 'stopped' && at === lastOpening && !busy && !pupil.archived && (
          <button type="button" className="quiet" onClick={() => testPupil(pupil)}>
            {t.retryExam}
          </button>
        )}
      </article>
    )
  }

  const preparing = running?.kind === 'exam' && !running.questions.length && !exam.live?.question && !exam.live?.graded
  const examCard = (item: Extract<LogItem, { kind: 'exam' }>, latest: boolean, docked = false) => {
    const pages: ExamPage[] = item.questions.map((q) => ({
      examiner: q.examiner,
      tone: toneOf(q.examiner),
      question: q.question,
      alternatives: q.alternatives,
      marked: markedRows(q),
      answer: q.answer,
      verdict: verdictOf(q),
    }))
    const live = !item.result && exam.live
    if (live)
      pages.push(
        live.graded
          ? {
              examiner: live.graded.examiner,
              tone: toneOf(live.graded.examiner),
              question: live.graded.question,
              alternatives: live.graded.alternatives,
              scanning: live.scanning,
            }
          : { examiner: live.examiner, tone: toneOf(live.examiner), question: live.question, alternatives: [], working: live.trail },
      )
    else if (!item.result && exam.running && !pages.length) pages.push({ examiner: '', tone: 1, question: '', alternatives: [], working: [] })
    return (
      <ExamCard
        key={item.at}
        docked={docked}
        pupilName={pupil.name}
        total={QUESTIONS}
        pages={pages}
        result={
          item.result && {
            results: item.result.results,
            line: resultLine(item, item.result.predicted),
            said: item.result.said,
          }
        }
        doubts={latest && !pupil.archived ? pupil.doubts.filter((d) => item.questions.some((q) => q.question === d)) : []}
        onExplain={(question) => {
          const at = misses.findIndex((q) => q.question === question)
          if (at < 0) return
          setFolded(false)
          setDoubt(at)
        }}
      />
    )
  }
  const speaking = preferences.teach === 'speaking' && voice.canListen
  const calm = introduced && !open && !exam.running && !busy && !starting && !choosing && !pupil.archived
  const offerSettings = calm && !preferences.settingsOffered && taught(pupil.notebook).length > 0
  const ways = !offerSettings && taught(pupil.notebook).length < 3 && !draft && calm
  const live = (className: string) => (
    <Pupil
      ref={character}
      color={coverColor(pupil.color)}
      sections={counts}
      seals={sealsOf(pupil)}
      worn={wornBy(pupil, badges)}
      className={className}
      pokable
    />
  )
  const pick = (start: string) => {
    setDraft(start)
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.setSelectionRange(start.length, start.length)
    })
  }
  return (
    <div
      className={styles.room}
      data-welcome={welcome || undefined}
      data-offer={offering || undefined}
      data-ways={ways || undefined}
      data-exam={exam.running || undefined}
      data-doubt={open ? true : undefined}
    >
      {slots.actions &&
        createPortal(
          <>
            {voice.canSpeak && voice.on && (
              <button
                type="button"
                className={styles.mute}
                onClick={voice.toggleMute}
                aria-pressed={!voice.muted}
                aria-label={voice.muted ? t.hear(pupil.name) : t.silence(pupil.name)}
              >
                <Icon name={voice.muted ? 'muted' : 'volume'} />
              </button>
            )}
            <button
              type="button"
              className={pupil.invited || choosing || starting ? 'quiet' : 'primary'}
              onClick={() => {
                setDoubt(null)
                setExplained(undefined)
                if (isReview(pupil)) setChoosing(true)
                else setStarting({})
              }}
              disabled={busy || exam.running || Boolean(starting) || pupil.archived}
            >
              {t.test}
            </button>
            <button
              type="button"
              className={styles.pill}
              onClick={() => setReading(reading ? false : { section: 'facts', focus: true })}
              aria-expanded={Boolean(reading)}
              aria-label={t.notebook(counts.facts + counts.guesses)}
              title={t.notebookTitle}
            >
              <Icon name="notebook" />
              <b>{counts.facts + counts.guesses}</b>
            </button>
            <PupilMenu
              pupil={pupil}
              badges={badges}
              findSource={search ? () => findSource(pupil.topic) : undefined}
              printSheet={() => {
                setReading({ section: reading ? reading.section : 'facts', focus: false })
                setTimeout(() => {
                  save({ ...pupil, printed: (pupil.printed ?? 0) + 1 })
                  print()
                }, 100)
              }}
            />
          </>,
          slots.actions,
        )}
      {moment[0] &&
        settled &&
        slots.pupil &&
        createPortal(
          <div className={styles.toast}>
            <AchievementMoment
              key={moment[0].id}
              id={moment[0].id}
              tier={moment[0].tier as Tier}
              title={titleOf(moment[0], locale)}
              detail={moment[0].description}
              onDone={nextMoment}
            />
          </div>,
          slots.pupil,
        )}
      {welcome ? (
        <div className={styles.hero}>
          {live(styles.view)}
          {welcome && (
            <article className={styles.hello} aria-label={pupil.name} aria-live="polite">
              {greeting(pupil, t).map((line, i) => (
                <p key={line} data-shown={shown > i || undefined}>
                  {line}
                </p>
              ))}
            </article>
          )}
        </div>
      ) : onStage ? (
        <div className={styles.stage}>{live(styles.onStage)}</div>
      ) : (
        slots.pupil &&
        createPortal(
          <div ref={flight} className={styles.flight} onWheel={(e) => log.current?.scrollBy(e.deltaX, e.deltaY)}>
            {live(styles.fill)}
          </div>,
          slots.pupil,
        )
      )}
      <div
        className={styles.log}
        ref={log}
        aria-live="polite"
        hidden={welcome && !failed}
        onScroll={(e) => {
          if (!frame.current) frame.current = requestAnimationFrame(follow)
          const box = e.currentTarget
          pinned.current = box.scrollHeight - box.scrollTop - box.clientHeight < 8
          lowest.current = Math.max(lowest.current, box.scrollTop)
          if (lowest.current - box.scrollTop > 24) {
            lowest.current = box.scrollTop
            if (open && doubt !== null && !explaining) setFolded(true)
          }
        }}
      >
        {!onStage && !welcome && <div ref={spacer} className={styles.spacer} />}
        <article className={styles.pupil} aria-label={pupil.name} data-tail={!speaks(log_[0], 'pupil') || undefined}>
          <p>{greeting(pupil, t).join(' ')}</p>
        </article>
        {log_.map((item, n, items) => {
          if (item.kind === 'exam') {
            if (exam.running && !item.result) return null
            return examCard(item, !items.slice(n + 1).some((later) => later.kind === 'exam'))
          }
          const m = item.message
          const i = item.at
          const box = regions.get(i)
          const referenced = m.from === 'me' && m.replyToDrawing !== undefined ? pupil.chat[m.replyToDrawing] : null
          const last = (m.from === 'pupil' || m.from === 'me') && !speaks(items[n + 1], m.from) && !(m.from === 'pupil' && busy && n === items.length - 1)
          return m.from === 'question' ? (
            <QuestionCard
              key={i}
              step={m.question.index + 1}
              total={QUESTIONS}
              examiner={m.question.examiner}
              tone={toneOf(m.question.examiner)}
              question={m.question.question}
              alternatives={m.question.alternatives}
              marked={markedRows(m.question)}
              answer={m.question.answer}
              verdict={verdictOf(m.question)}
            />
          ) : m.from === 'result' || examLine(m) === 'stopped' ? null : examLine(m) ? (
            statusLine(i)
          ) : m.from === 'noted' ? (
            <button
              key={i}
              id={`message-${i}`}
              type="button"
              className={styles.noted}
              aria-label={`${t.system}: ${m.text}`}
              aria-haspopup="dialog"
              onClick={() => {
                const named = (m.text.match(/\d+/g) ?? []).map(Number)
                setFresh(named)
                setReading({ section: 'facts', focus: true })
                requestAnimationFrame(() => document.getElementById(`fact-${named[0]}`)?.scrollIntoView({ block: 'center' }))
              }}
            >
              <Pill tone="ink" dot={/(fato|fact) \d/.test(m.text) ? 'var(--section-facts)' : 'var(--section-guesses)'}>
                {m.text}
              </Pill>
            </button>
          ) : (
            <article
              key={i}
              id={`message-${i}`}
              className={styles[m.from]}
              aria-label={m.from === 'me' ? t.you : m.from === 'pupil' ? pupil.name : t.system}
              data-tail={last || undefined}
            >
              {referenced && 'drawing' in referenced && referenced.drawing && (
                <a className={styles.drawingLink} href={`#message-${m.replyToDrawing}`}>
                  {referenced.from === 'pupil' ? t.partOfDrawing : t.yourDrawing}
                </a>
              )}
              {m.drawing && !box && <DrawingImage className={styles.drawing} src={m.drawing} alt={m.from === 'me' ? t.yourDrawing : t.partOfDrawing} />}
              {m.drawing && box && (
                <span className={styles.drawingFrame}>
                  {/* biome-ignore lint/performance/noImgElement: the user's drawing is an inline image */}
                  <img className={styles.drawing} src={m.drawing} alt={m.from === 'me' ? t.yourDrawing : t.partOfDrawing} />
                  <span
                    className={styles.region}
                    style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}
                  />
                </span>
              )}
              <p>{m.text}</p>
              {m.from === 'pupil' && m.drawingPart && (
                <a className={styles.drawingLink} href={`#message-${m.drawingPart.source}`}>
                  {t.viewOriginal}
                </a>
              )}
            </article>
          )
        })}
        {busy && (
          <div className={styles.pupil} role="status" aria-label={pupil.name} data-tail>
            <StepTrail
              steps={[...trail.map((label) => ({ label, state: 'done' as const })), { label: trail.length ? t.thinking : t.reading, state: 'active' }]}
            />
          </div>
        )}
        {failed && (
          <div className={styles.failed} role="alert" aria-label={t.system}>
            <p>
              {t.notSent} {failed === 'turn' ? t.backInField : t.tryAgain}
            </p>
            {failed === 'turn' && (
              <button type="submit" form="composer" className="primary" disabled={busy || !draft.trim()}>
                {t.sendAgain}
              </button>
            )}
          </div>
        )}
      </div>
      {running?.kind === 'exam' &&
        statusLine(
          pupil.chat.findLastIndex((m) => examLine(m) === 'started'),
          true,
        )}
      {running?.kind === 'exam' && examCard(running, true, true)}

      {open && doubt !== null && !explaining && (
        <DoubtCard
          step={doubt + 1}
          total={misses.length}
          examiner={open.examiner}
          tone={toneOf(open.examiner)}
          question={open.question}
          intro={back && doubt === firstDoubt ? returningLine(back, locale) : undefined}
          answer={open.marked.length ? open.answer : undefined}
          used={usedFacts(open.marked, pupil.notebook, locale)}
          actions={doubtActions}
          noted={explained}
          onRetry={busy || !pupil.sealed ? undefined : retry}
          collapsed={folded}
          onToggle={() => setFolded(!folded)}
          onClose={() => setDoubt(null)}
        />
      )}
      {offering && !open && !exam.running && (
        <section className={styles.invite} aria-label={t.sources}>
          <div>
            <p>{t.readSource(pupil.topic)}</p>
            <p className="muted small">{t.readLine}</p>
          </div>
          <div className={styles.actions}>
            <button type="button" className="quiet" onClick={() => save({ ...pupil, offered: true })}>
              {t.notNow}
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                save({ ...pupil, offered: true })
                findSource(pupil.topic)
              }}
            >
              {t.search}
            </button>
          </div>
        </section>
      )}
      {offerSettings && <SettingsCard dismiss={() => setPreferences({ settingsOffered: true })} />}
      <TeachWays
        shown={ways}
        topic={pupil.topic}
        canListen={voice.canListen}
        onPick={pick}
        onSpeak={() => {
          before.current = ''
          voice.listen()
        }}
      />
      {action &&
        !ways &&
        !offerSettings &&
        !open &&
        !offering &&
        !pupil.invited &&
        !pupil.archived &&
        !starting &&
        !choosing &&
        settled &&
        introduced &&
        !welcome && <MissionCard label={t.nextStep} line={missionLine(mission, pupil.name, locale)} action={action} />}
      {!open && !pupil.archived && (pupil.invited || choosing) && !exam.running && !starting && (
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
            <Icon name="close" />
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
                  className="quiet"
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
      {starting && !exam.running && (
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
      <div className={styles.dock}>
        {pupil.archived && (
          <div className={styles.archived}>
            <p>{t.archived(pupil.name)}</p>
            <button type="button" className="quiet" onClick={() => save({ ...pupil, archived: undefined })}>
              {t.unarchive}
            </button>
          </div>
        )}
        <form
          hidden={pupil.archived}
          id="composer"
          className={styles.composer}
          onSubmit={send}
          // Pressing a composer button keeps focus in the field: a blur brings the phone menu bar back and moves the button out from under the finger mid-tap.
          onPointerDown={(e) => {
            if (e.target !== input.current && (e.target as HTMLElement).closest('button')) e.preventDefault()
          }}
          data-hidden={!introduced || undefined}
          data-keyboard={keyboard || undefined}
          data-speaking={speaking || undefined}
        >
          {drawingQuestion && !drawing && !exam.running && (
            <div className={styles.attached}>
              <a href={`#message-${pupil.drawingQuestion}`} title={t.replyingToPart}>
                {/* biome-ignore lint/performance/noImgElement: the crop is an inline image */}
                <img src={drawingQuestion.drawing} alt={t.replyingToPart} />
              </a>
              <button type="button" aria-label={t.stopReplyingToPart} onClick={() => save({ ...pupil, drawingQuestion: undefined })}>
                <Icon name="close" />
              </button>
            </div>
          )}
          {drawing && (
            <div className={styles.attached}>
              <DrawingImage src={drawing} alt={t.attached} />
              <button type="button" aria-label={t.removeDrawing} onClick={() => setDrawing(null)}>
                <Icon name="close" />
              </button>
            </div>
          )}
          <input
            ref={input}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              if (!e.target.value) {
                setPasted(0)
                setSpokenDraft(false)
              }
            }}
            onPaste={(e) => setPasted(pasted + e.clipboardData.getData('text').length)}
            maxLength={500}
            autoComplete="off"
            placeholder={
              exam.running
                ? t.inExam(pupil.name)
                : voice.listening
                  ? voice.hearing
                    ? t.hearing
                    : t.starting
                  : drawing
                    ? t.explainDrawing(pupil.name)
                    : open
                      ? t.ownWords
                      : t.teachSomething(pupil.name)
            }
            disabled={exam.running}
            aria-label={exam.running ? t.fieldOff : t.yourMessage}
          />
          {preferences.drawing && (
            <button
              type="button"
              className="round"
              disabled={busy || exam.running || voice.listening}
              onClick={() => setDrawingOpen(true)}
              aria-label={drawing ? t.changeDrawing : t.draw}
              title={drawing ? t.changeDrawing : t.draw}
            >
              <Icon name="draw" />
            </button>
          )}
          {speaking && draft.trim() && !voice.listening && (
            <button type="submit" className={`round ${styles.send}`} disabled={busy || exam.running} aria-label={t.send}>
              <Icon name="send" />
            </button>
          )}
          {voice.canListen && (speaking || voice.listening || !draft.trim()) ? (
            <button
              type="button"
              className={voice.listening ? `round ${styles.send}` : `icon ${styles.mic}`}
              data-listening={voice.hearing || undefined}
              data-mic
              disabled={busy || exam.running}
              onClick={() => {
                if (!voice.listening) before.current = draft.trim()
                voice.listen()
              }}
              aria-pressed={voice.listening}
              aria-label={voice.listening ? t.stopListening : t.speak}
              aria-keyshortcuts="Meta+Shift+Space Control+Shift+Space"
            >
              <Icon name={voice.listening ? 'stop' : 'spoken'} />
            </button>
          ) : (
            <button type="submit" className={`round ${styles.send}`} disabled={busy || exam.running || !draft.trim()} aria-label={t.send}>
              <Icon name="send" />
            </button>
          )}
        </form>
        <p className={`muted small ${styles.hint}`} data-hidden={!introduced || pupil.archived || undefined} aria-live="polite">
          {preparing ? t.preparing : voice.stopped}
        </p>
      </div>

      {reading && (
        <Notebook
          pupil={pupil}
          fresh={fresh}
          section={reading.section}
          choose={(section) => setReading((shown) => shown && { ...shown, section })}
          focus={reading.focus}
          close={() => setReading(false)}
          openDoubt={(question) => {
            const at = misses.findIndex((q) => q.question === question)
            if (at >= 0) {
              setFolded(false)
              setDoubt(at)
            }
            setReading(false)
          }}
          opened={() => save({ ...pupil, sourceRead: pupil.sourceRead ?? 'opened' })}
          rewrite={async (text) => {
            try {
              const { notebook } = await post<{ notebook: Fact[] }>('notes', { topic: pupil.topic, text })
              if (!notebook.length) return false
              const next = withContext(pupil, text, notebook)
              save(next)
              setFresh(next.context?.facts ?? [])
              return true
            } catch {
              return false
            }
          }}
          seeLesson={(n) => {
            const message = document.getElementById(`message-${taughtAt(pupil.chat, n)}`)
            if (!message) return
            return () => {
              if (matchMedia('(max-width: 899px)').matches) setReading(false)
              message.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
              message.removeAttribute('data-shown')
              void message.offsetWidth
              message.setAttribute('data-shown', '')
            }
          }}
        />
      )}
      {drawingOpen && (
        <Drawing
          attach={setDrawing}
          close={() => setDrawingOpen(false)}
          kept={sketch.strokes}
          base={sketch.base === undefined && !sketch.strokes.length ? (drawing ?? null) : (sketch.base ?? null)}
          keep={(strokes, base) => setSketch({ strokes, base })}
        />
      )}
      {searching && (
        <SourceSearch
          pupil={pupil}
          query={query}
          save={(sources) => save({ ...pupil, sources })}
          close={() => setSearching(false)}
          opened={() => save({ ...pupil, sourceRead: pupil.sourceRead ?? 'opened' })}
        />
      )}
    </div>
  )
}
