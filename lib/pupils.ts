import type { Sections } from '../components/pupil/reactions'
import type { Wearing } from './achievements'
import type { Temperament } from './core/moves'
import type { Fact, Guess } from './core/notebook'
import type { Source } from './sources'

export const COLORS = [
  { name: 'orange', label: 'Laranja' },
  { name: 'yellow', label: 'Amarelo' },
  { name: 'pink', label: 'Rosa' },
  { name: 'purple', label: 'Roxo' },
  { name: 'blue', label: 'Azul' },
  { name: 'cyan', label: 'Ciano' },
  { name: 'green', label: 'Verde' },
  { name: 'red', label: 'Vermelho' },
] as const
export type PupilColor = (typeof COLORS)[number]['name']

/** The topics with a hand-written exam. They must match data/exams; the test checks it. */
export const TOPICS = ['Juros compostos', 'Fases da Lua', 'Fotossíntese']

/** How much the user said they already know of the topic, asked once in the first run. It changes no prompt. */
export const KNOWN = [
  { value: 'starting', label: 'Estou começando' },
  { value: 'some', label: 'Já sei um pouco' },
  { value: 'well', label: 'Sei bem' },
] as const
export type Known = (typeof KNOWN)[number]['value']

/**
 * A line of the conversation. A pupil reply keeps the steps the pipeline finished for it and how long it took. A message
 * of the user may carry a drawing as a data URL: it is shown in the conversation and never sent to the server.
 * `at` is set on the message that starts an exchange; the lines that follow it belong to its day.
 */
export type Message = (
  | { from: 'me' | 'pupil' | 'noted' | 'system'; text: string; steps?: string[]; seconds?: number; drawing?: string }
  | { from: 'question'; question: ExamQuestion }
  | { from: 'result'; results: boolean[]; known: string[]; rejected?: string[]; unknown: string[] }
) & { at?: number }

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
  /** The round of each exam in `scores`, for the score per round. */
  examRounds?: number[]
  /** The sealed exams of earlier rounds, sent back so a new round repeats none of their questions. */
  previous?: string[]
  /** Whether the examiners are offering a new round, after an exam the pupil passed. */
  invited?: boolean
  /** How many times the user replaced a fact they had taught, for the "Seu Conhecimento" page. */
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
  /** The user's first message to the pupil and the facts noted from it, kept so the user can rewrite it. */
  context?: { text: string; facts: number[] }
  /** What the user wrote in the first run when it could not be noted. The room puts it back in the field until a message is sent. */
  unsent?: { text: string; pasted: number; spoken: boolean }
  /** Put away on the archive shelf, out of the main shelf, until the user takes it back. */
  archived?: true
  /** The items the user put on this pupil. `wornBy` in `lib/achievements.ts` limits them to what the user's badges released. */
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

/**
 * The line of the conversation where fact `n` was last noted: the user's message before its "Anotado no caderno" line,
 * or that line when no message precedes it. -1 when no lesson noted it.
 */
export function taughtAt(chat: Message[], n: number) {
  const named = new RegExp(`\\bfato ${n}\\b`, 'i')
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
