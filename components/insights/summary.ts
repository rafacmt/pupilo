import { taught } from '../../lib/core/notebook'
import type { Origin } from '../../lib/origin'
import type { PupilColor, PupilRecord } from '../../lib/pupils'

/** `rejected`: the pupil answered from its notebook and the answer was not accepted. `open`: it had nothing to answer with. */
export type QuestionStatus = 'known' | 'learned' | 'rejected' | 'open'

export type PupilInsight = {
  id: string
  name: string
  topic: string
  color: PupilColor
  facts: number
  doubts: number
  /** The score of each exam, oldest first: the record's history, or the result cards in the conversation for older records. */
  scores: number[]
  /** Each exam with its round, oldest first. The round is `null` for exams saved before rounds were kept. */
  history: { round: number | null; score: number }[]
  questions: Record<QuestionStatus, string[]>
}

export type Insights = {
  /** The pupil with the most open doubts, or `null` when nobody has one. */
  review: PupilInsight | null
  totals: { topics: number; facts: number; exams: number; doubts: number }
  pupils: PupilInsight[]
  teaching: { facts: number; corrected: number; asked: number; answered: number; how: Record<Origin, number> }
}

const WHY_OR_HOW = /\b(por qu[eê]|como)\b[^?]*\?/i

function insightOf(pupil: PupilRecord): PupilInsight {
  const missed = new Set<string>()
  const last = new Map<string, QuestionStatus>()
  const scores: number[] = []
  for (const message of pupil.chat) {
    if (message.from === 'result') scores.push(message.results.filter(Boolean).length)
    if (message.from !== 'question' || message.question.ungraded) continue
    const { question, right, marked } = message.question
    last.set(question, right ? (missed.has(question) ? 'learned' : 'known') : marked.length ? 'rejected' : 'open')
    if (!right) missed.add(question)
  }
  for (const q of pupil.failed ?? []) if (q.learned) last.set(q.question, 'learned')

  const questions: PupilInsight['questions'] = { known: [], learned: [], rejected: [], open: [] }
  for (const [question, status] of last) questions[status].push(question)
  const taken = pupil.scores ?? scores

  return {
    id: pupil.id,
    name: pupil.name,
    topic: pupil.topic,
    color: pupil.color,
    facts: taught(pupil.notebook).length,
    doubts: pupil.doubts.length,
    scores: taken,
    history: taken.map((score, i) => ({ round: pupil.examRounds?.[i] ?? null, score })),
    questions,
  }
}

/** How many of the pupil's "why" and "how" questions were followed by a new fact before it spoke again. */
function answersOf(pupil: PupilRecord) {
  let asked = 0
  let answered = 0
  let waiting = false
  for (const message of pupil.chat) {
    if (message.from === 'noted' && waiting) {
      answered++
      waiting = false
    }
    if (message.from !== 'pupil') continue
    waiting = WHY_OR_HOW.test(message.text)
    if (waiting) asked++
  }
  return { asked, answered }
}

/**
 * Everything the "Seu Conhecimento" page shows, computed from the records in the browser.
 * It reads questions and counts only: never an answer key, and never a criterion.
 */
export function summarise(pupils: PupilRecord[]): Insights {
  const each = pupils.map(insightOf)
  const answers = pupils.map(answersOf)
  const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)
  const mostDoubts = each.reduce<PupilInsight | null>((top, p) => (p.doubts > (top?.doubts ?? 0) ? p : top), null)

  return {
    review: mostDoubts,
    totals: {
      topics: new Set(pupils.map((p) => p.topic)).size,
      facts: sum(each.map((p) => p.facts)),
      exams: sum(each.map((p) => p.scores.length)),
      doubts: sum(each.map((p) => p.doubts)),
    },
    pupils: each,
    teaching: {
      facts: sum(each.map((p) => p.facts)),
      corrected: sum(pupils.map((p) => p.corrected ?? 0)),
      asked: sum(answers.map((a) => a.asked)),
      answered: sum(answers.map((a) => a.answered)),
      how: {
        spoken: sum(pupils.map((p) => taught(p.notebook).filter((f) => f.how === 'spoken').length)),
        typed: sum(pupils.map((p) => taught(p.notebook).filter((f) => f.how === 'typed').length)),
        pasted: sum(pupils.map((p) => taught(p.notebook).filter((f) => f.how === 'pasted').length)),
      },
    },
  }
}
