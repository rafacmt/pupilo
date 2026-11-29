import { taught } from '../../lib/core/notebook'
import type { Origin } from '../../lib/origin'
import { AREAS, type Area, type Attempt, areaOf, localDay, type PupilColor, type PupilRecord } from '../../lib/pupils'

/** `rejected`: the pupil answered from its notebook and the answer was not accepted. `open`: it had nothing to answer with. */
export type QuestionStatus = 'known' | 'learned' | 'rejected' | 'open'

export type PupilInsight = {
  id: string
  name: string
  topic: string
  color: PupilColor
  facts: number
  doubts: number
  /** The score of the first attempt of each round, oldest first: the only scores that count for levels and achievements. */
  scores: number[]
  /** Every exam taken, reviews included, oldest first. The round is `null` for exams saved before rounds were kept. */
  history: (Omit<Attempt, 'round'> & { round: number | null })[]
  questions: Record<QuestionStatus, string[]>
}

/** One cell of the calendar strip: a local day, whether a lesson turn noted a fact on it, and whether it is still to come. */
export type Day = { day: string; taught: boolean; later: boolean }

export type Insights = {
  /** The pupil with the most open doubts, or `null` when nobody has one. */
  review: PupilInsight | null
  totals: { topics: number; facts: number; exams: number; doubts: number }
  pupils: PupilInsight[]
  teaching: { facts: number; corrected: number; asked: number; answered: number; how: Record<Origin, number> }
  /** Exam questions a pupil missed and later answered right, across pupils. */
  learned: number
  /** Facts and exams per study area, by suggested topic, with free topics under `null`. `null` when no area was chosen. */
  areas: { area: Area | null; facts: number; exams: number }[] | null
  /**
   * Days with a lesson turn that noted a fact, the last four weeks from Monday as a strip, and whether some pupil
   * has taught facts from before days were kept, which the count leaves out.
   */
  days: { taught: number; weeks: Day[][]; undated: boolean }
}

const WEEKS = 4

const dateOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** The last `WEEKS` weeks, Monday first, ending with the week of `today`. */
function strip(taught: Set<string>, today: string): Day[][] {
  const end = dateOf(today)
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - ((end.getDay() + 6) % 7) - 7 * (WEEKS - 1))
  return Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = localDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d))
      return { day, taught: taught.has(day), later: day > today }
    }),
  )
}

export const WHY_OR_HOW = /\b(por qu[eê]|como)\b[^?]*\?/i

/**
 * Every exam of `pupil`, oldest first. Older records kept only scores and rounds, or only the result cards in the
 * conversation; there, an exam of a round already taken is a review.
 */
function attemptsOf(pupil: PupilRecord, fromChat: number[]): PupilInsight['history'] {
  if (pupil.attempts) return pupil.attempts
  return (pupil.scores ?? fromChat).map((score, i) => {
    const round = pupil.examRounds?.[i] ?? null
    return round !== null && pupil.examRounds?.slice(0, i).includes(round) ? { round, score, review: true as const } : { round, score }
  })
}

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
  const history = attemptsOf(pupil, scores)

  return {
    id: pupil.id,
    name: pupil.name,
    topic: pupil.topic,
    color: pupil.color,
    facts: taught(pupil.notebook).length,
    doubts: pupil.doubts.length,
    scores: history.filter((a) => !a.review).map((a) => a.score),
    history,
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
 * Everything the Progresso pages and a pupil's exams page show, computed from the records in the browser and the study areas
 * chosen in it. It reads questions, counts and days only: never an answer key, and never a criterion.
 */
export function summarise(pupils: PupilRecord[], chosen: Area[] = [], today = localDay()): Insights {
  const each = pupils.map(insightOf)
  const answers = pupils.map(answersOf)
  const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)
  const mostDoubts = each.reduce<PupilInsight | null>((top, p) => (p.doubts > (top?.doubts ?? 0) ? p : top), null)
  const days = new Set(pupils.flatMap((p) => p.days ?? []))
  const rows = [...AREAS.map((a) => a.value), null].flatMap((area) => {
    const inArea = each.filter((p) => areaOf(p.topic) === area)
    if (!inArea.length && (area === null || !chosen.includes(area))) return []
    return [{ area, facts: sum(inArea.map((p) => p.facts)), exams: sum(inArea.map((p) => p.history.length)) }]
  })

  return {
    review: mostDoubts,
    totals: {
      topics: new Set(pupils.map((p) => p.topic)).size,
      facts: sum(each.map((p) => p.facts)),
      exams: sum(each.map((p) => p.history.length)),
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
    learned: sum(each.map((p) => p.questions.learned.length)),
    areas: chosen.length ? rows : null,
    days: {
      taught: days.size,
      weeks: strip(days, today),
      undated: pupils.some((p) => !p.days?.length && taught(p.notebook).some((f) => !f.prior)),
    },
  }
}
