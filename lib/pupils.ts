import type { Sections } from '../components/pupil/reactions'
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
] as const
export type PupilColor = (typeof COLORS)[number]['name']

/** The topics with a hand-written exam. They must match data/exams; the test checks it. */
export const TOPICS = ['Juros compostos', 'Fases da Lua', 'Fotossíntese']

/** A line of the conversation. A pupil reply keeps the steps the pipeline finished for it and how long it took. */
export type Message = { from: 'me' | 'pupil' | 'noted'; text: string; steps?: string[]; seconds?: number }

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
  doubts: string[]
  sources?: Source[]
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

/** The counts the character shows, derived from the record. */
export const sectionsOf = (p: PupilRecord): Sections => ({
  facts: p.notebook.filter((f) => !f.from).length,
  guesses: p.notebook.filter((f) => f.from).length,
  doubts: p.doubts.length,
  exam: p.score,
})
