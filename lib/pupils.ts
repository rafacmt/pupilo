import type { Sections } from '../components/pupil/reactions'
import type { Wearing } from './badges'
import type { Locale } from './core/locale'
import type { Temperament } from './core/moves'
import type { Fact, Guess } from './core/notebook'
import type { DrawingPart } from './drawing'
import type { Source } from './sources'

export const COLORS = [
  { name: 'orange', label: 'Laranja', en: 'Orange' },
  { name: 'yellow', label: 'Amarelo', en: 'Yellow' },
  { name: 'pink', label: 'Rosa', en: 'Pink' },
  { name: 'purple', label: 'Roxo', en: 'Purple' },
  { name: 'blue', label: 'Azul', en: 'Blue' },
  { name: 'cyan', label: 'Ciano', en: 'Cyan' },
] as const
export type PupilColor = (typeof COLORS)[number]['name']

/** The topics with a hand-written exam. They must match data/exams; the test checks it. */
export const TOPICS = ['Juros compostos', 'Fases da Lua', 'Fotossíntese']

/** The four BNCC areas of Ensino Médio, chosen on the first run and on the preferences page. */
export const AREAS = [
  { value: 'languages', label: 'Linguagens', en: 'Languages' },
  { value: 'math', label: 'Matemática', en: 'Mathematics' },
  { value: 'nature', label: 'Ciências da Natureza', en: 'Natural Sciences' },
  { value: 'humanities', label: 'Ciências Humanas', en: 'Humanities' },
] as const
export type Area = (typeof AREAS)[number]['value']

/**
 * Topic names only, ordinary Ensino Médio chapters, in both languages. A topic here without a prepared exam is like any
 * free topic; the prepared exams are keyed by the Portuguese name only.
 */
const SUGGESTED: Record<Area, Record<Locale, string>[]> = {
  languages: [
    { pt: 'Figuras de linguagem', en: 'Figures of speech' },
    { pt: 'Modernismo no Brasil', en: 'Modernism in Brazil' },
    { pt: 'Variação linguística', en: 'Language variation' },
  ],
  math: [
    { pt: 'Juros compostos', en: 'Compound interest' },
    { pt: 'Função afim', en: 'Linear functions' },
    { pt: 'Probabilidade', en: 'Probability' },
  ],
  nature: [
    { pt: 'Fases da Lua', en: 'Phases of the Moon' },
    { pt: 'Fotossíntese', en: 'Photosynthesis' },
    { pt: 'Leis de Newton', en: "Newton's laws" },
  ],
  humanities: [
    { pt: 'Revolução Industrial', en: 'Industrial Revolution' },
    { pt: 'Era Vargas', en: 'Vargas Era' },
    { pt: 'Globalização', en: 'Globalization' },
  ],
}

/** The area whose suggested topics include `topic` in either language, or `null` for a topic the user wrote. Never guessed from the text. */
export const areaOf = (topic: string): Area | null => AREAS.find((a) => SUGGESTED[a.value].some((t) => t.pt === topic || t.en === topic))?.value ?? null

/** The local calendar day of `date`, as YYYY-MM-DD, with no time. */
export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** `days` with `day` added once. */
export const withDay = (days: string[] | undefined, day: string) => (days?.includes(day) ? days : [...(days ?? []), day])

/**
 * The topics to suggest for the chosen areas, in `locale`, those with a prepared exam first; with no area, the prepared
 * ones. In English they are the counterparts of the Portuguese topics, which have no hand-written exam.
 */
export function suggestedTopics(areas: Area[], locale: Locale = 'pt'): string[] {
  const all = AREAS.flatMap((a) => (!areas.length || areas.includes(a.value) ? SUGGESTED[a.value] : []))
  const prepared = all.filter((t) => TOPICS.includes(t.pt))
  return [...prepared, ...(areas.length ? all.filter((t) => !TOPICS.includes(t.pt)) : [])].map((t) => t[locale])
}

/** How much the user said they already know of the topic, asked once in the first run. It changes no prompt. */
export const KNOWN = [
  { value: 'starting', label: 'Estou começando', en: "I'm just starting" },
  { value: 'some', label: 'Já sei um pouco', en: 'I know a little' },
  { value: 'well', label: 'Sei bem', en: 'I know it well' },
] as const
export type Known = (typeof KNOWN)[number]['value']

/**
 * A line of the conversation. A pupil reply keeps the steps the pipeline finished for it and how long it took. A message
 * may carry a drawing as a data URL: the user's own, or the part of it the pupil asks about.
 */
export type Message =
  | {
      from: 'me' | 'pupil' | 'noted' | 'system'
      text: string
      steps?: string[]
      seconds?: number
      drawing?: string
      drawingPart?: DrawingPart
      replyToDrawing?: number
    }
  | { from: 'question'; question: ExamQuestion }
  | { from: 'result'; results: boolean[]; known: string[]; rejected?: string[]; unknown: string[]; predicted?: number; said?: string }

/** The bubbles of the preceding pupil turn, bounded by the previous speaker or an exam event. */
export function lastPupilTurn(chat: Message[]): string {
  const spoken: string[] = []
  for (let i = chat.length - 1; i >= 0; i--) {
    const message = chat[i]
    if (message.from === 'system' && !spoken.length && /^(Badge|Insígnia) · /.test(message.text)) continue
    if (message.from === 'pupil' && message.drawingPart) continue
    if (message.from !== 'pupil') break
    spoken.unshift(message.text)
  }
  return spoken.join(' ').slice(-2000)
}

/** How many questions an exam asks, and how many right answers pass it. */
export const QUESTIONS = 6
export const PASS = 5

/** One exam question as it was asked and answered. `alternatives` are the user's facts shown as options. */
export type ExamQuestion = {
  index: number
  examiner: string
  question: string
  alternatives: { fact: number; text: string }[]
  marked: number[]
  answer: string
  right: boolean
  learned?: boolean
  /** Asked by an examiner visiting the lesson: shown with no grade, and it changes no score. */
  ungraded?: true
}

/** Who wrote an exam's questions: the team (the hand-written first round of three topics), the model, or a teacher. */
export type Author = 'team' | 'model' | 'teacher'

/**
 * One exam taken. A round is six new questions; a review asks the same six again and counts for no level,
 * achievement or diploma. `predicted` is the score the user guessed before it started, when they gave one.
 */
export type Attempt = { round: number; review?: true; score: number; day?: string; author?: Author; predicted?: number }

/** Who wrote the questions of `round` for `topic`: the team only for round 1 of a topic with a hand-written exam. */
export function authorOf(topic: string, round: number): Author {
  const plain = (t: string) => t.toLowerCase().replace(/[?.!\s]+$/, '')
  return round === 1 && TOPICS.some((t) => plain(t) === plain(topic)) ? 'team' : 'model'
}

/** Everything about one pupil. It lives in the browser; the server keeps nothing. */
export type PupilRecord = {
  id: string
  name: string
  color: PupilColor
  topic: string
  temperament: Temperament
  notebook: Fact[]
  pending: Guess | null
  chat: Message[]
  turn: number
  sealed: string | null
  score: number | null
  /** The exam round the sealed key belongs to, from 1, and the score of every exam taken. */
  round?: number
  scores?: number[]
  /** The round of each exam in `scores`, for the score per round. Records from before `attempts` was kept. */
  examRounds?: number[]
  /** Every exam taken, oldest first. Newer records keep this instead of `scores` and `examRounds`. */
  attempts?: Attempt[]
  /** The sealed exams of earlier rounds, sent back so a new round repeats none of their questions. */
  previous?: string[]
  /** Whether the examiners are offering a new round, after any finished exam. */
  invited?: boolean
  /** How many times the user replaced a fact they had taught, for the Progresso pages. */
  corrected?: number
  doubts: string[]
  /** The questions of the last exam that were not answered right, for the doubt cards. */
  failed?: ExamQuestion[]
  sources?: Source[]
  /** Lesson turns that noted a new fact, and the questions of this round examiners already asked in a visit. */
  taughtTurns?: number
  visited?: number[]
  /** The answer to "Quanto você já sabe?", and whether the room already offered a source search for it. */
  known?: Known
  offered?: true
  /** The local days, YYYY-MM-DD, on which a lesson turn noted a fact. Records from before it was kept have none. */
  days?: string[]
  /** Counters for achievements: lessons taught again in the user's own words after the pupil asked, questions the
   * pupil said it did not know, whether a source was opened and then a fact taught, and print requests. */
  ownWords?: number
  untaught?: number
  sourceRead?: 'opened' | 'taught'
  printed?: number
  /** "Sem consulta" as the user set it: while they write, the notebook and the source search stay closed. */
  headOnly?: boolean
  /** The pupil this one re-teaches from a blank notebook, with the same round-1 exam. */
  from?: string
  /** Set when a teacher's class link created the pupil: its round-1 exam is the class's. */
  author?: 'teacher'
  /** Set when a Pupilo Escola task created the pupil: its row in the class's `pupils`, kept up to date. */
  escola?: { pupil: string }
  /** The user's first message to the pupil and the facts noted from it, kept so the user can rewrite it. */
  context?: { text: string; facts: number[] }
  /** What the user wrote in the first run when it could not be noted. The lesson puts it back in the field until a message is sent. */
  unsent?: { text: string; pasted: number; spoken: boolean }
  /** A pasted message waiting for the teacher's own words. An explicit null removes its drawing. */
  rewrite?: { source: number; drawing?: string | null }
  /** The crop message currently selected in the composer, if the teacher is replying to a part. */
  drawingQuestion?: number
  /** Put away on the archive shelf, out of the main shelf, until the user takes it back. */
  archived?: true
  /** The items the user put on this pupil. `wornBy` in `lib/badges.ts` limits them to what the user's badges released. */
  wearing?: Wearing
}

export const newPupil = (id: string, name: string, topic: string, color: PupilColor): PupilRecord => ({
  id,
  name,
  color,
  topic,
  temperament: 'curious',
  notebook: [],
  pending: null,
  chat: [],
  turn: 0,
  sealed: null,
  score: null,
  doubts: [],
})

/** Whether "Sem consulta" is on: as the user set it, else on once the pupil has taken an exam and off before. */
export const headOnlyOf = (pupil: PupilRecord) => pupil.headOnly ?? Boolean(pupil.attempts?.length || pupil.scores?.length)

/**
 * A pupil with a blank notebook, the same topic and colour as `pupil` and its round-1 exam, so the user teaches
 * the topic again from memory and the two first rounds can be compared. `null` when `pupil` has no round-1 exam.
 */
export function teachAgain(pupil: PupilRecord, id: string): PupilRecord | null {
  const first = (pupil.round ?? 1) === 1 ? pupil.sealed : (pupil.previous?.[0] ?? null)
  if (!first) return null
  return { ...newPupil(id, `${pupil.name.slice(0, 14)} 2`, pupil.topic, pupil.color), sealed: first, round: 1, from: pupil.from ?? pupil.id }
}

/**
 * The line of the conversation where fact `n` was last noted: the user's message before its "Anotado no caderno" line,
 * or that line when no message precedes it. -1 when no lesson noted it.
 */
export function taughtAt(chat: Message[], n: number) {
  const named = new RegExp(`\\b(?:fato|fact) ${n}\\b`, 'i')
  const i = chat.findLastIndex((m) => m.from === 'noted' && named.test(m.text))
  return chat[i - 1]?.from === 'me' ? i - 1 : i
}

/** The counts the character shows, derived from the record. */
export const sectionsOf = (p: PupilRecord): Sections => ({
  facts: p.notebook.filter((f) => !f.from).length,
  guesses: p.notebook.filter((f) => f.from).length,
  doubts: p.doubts.length,
  exam: p.score,
})
