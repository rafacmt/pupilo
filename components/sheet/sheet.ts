import { bnccFor, bnccGaps } from '../../lib/bncc'
import { taught } from '../../lib/core/notebook'
import type { Origin } from '../../lib/origin'
import type { PupilRecord } from '../../lib/pupils'
import { summarise } from '../insights/summary'

/**
 * What the sheet for a teacher shows, picked field by field from the record so nothing else can reach it: the
 * exams with their kind, day, score, guess and author; each question of the latest exam with its verdict and the
 * numbers of the facts the pupil marked; the open doubts; every taught fact with how it was taught; and the BNCC codes
 * of the topic and of the questions not accepted. Never a criterion.
 */
export function sheetOf(pupil: PupilRecord) {
  const results = pupil.chat.flatMap((m, i) => (m.from === 'result' ? [{ index: i, count: m.results.length }] : []))
  const last = results.at(-1)
  const questions = last?.count
    ? pupil.chat
        .slice((results.at(-2)?.index ?? -1) + 1, last.index)
        .flatMap((m) =>
          m.from === 'question' && !m.question.ungraded ? [{ question: m.question.question, right: m.question.right, facts: [...m.question.marked] }] : [],
        )
        .slice(-last.count)
    : []
  return {
    name: pupil.name,
    topic: pupil.topic,
    attempts: summarise([pupil]).pupils[0].history.map((a) => ({
      round: a.round,
      review: Boolean(a.review),
      day: a.day ?? null,
      score: a.score,
      predicted: a.predicted ?? null,
      author: a.author ?? null,
    })),
    questions,
    doubts: [...pupil.doubts],
    facts: taught(pupil.notebook).map((f) => ({ n: f.n, text: f.text, how: (f.how ?? null) as Origin | null })),
    bncc: bnccFor(pupil.topic),
    bnccGaps: bnccGaps(questions.filter((q) => !q.right).map((q) => q.question)),
  }
}
