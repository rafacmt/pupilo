import compoundInterest from '../../data/exams/compound-interest.json'
import moon from '../../data/exams/moon.json'
import photosynthesis from '../../data/exams/photosynthesis.json'
import type { AnswerKey } from './exam'

/** A hand-written exam, with the teaching the leakage eval uses. Server only: it holds the criteria. */
export type PreparedExam = AnswerKey & {
  teaching: string[]
  partial: { teaching: string[]; knows: number[] }
  mistake: { message: string; word: string; question: number }
}

export const PREPARED: PreparedExam[] = [photosynthesis, compoundInterest, moon]

const normalized = (topic: string) => topic.toLowerCase().replace(/[?.!\s]+$/, '')

/** The hand-written answer key for a topic, if there is one. */
export function preparedAnswerKey(topic: string): AnswerKey | null {
  const exam = PREPARED.find((p) => normalized(p.topic) === normalized(topic))
  return exam ? { topic: exam.topic, questions: exam.questions } : null
}
