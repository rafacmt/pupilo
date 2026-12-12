import type { Locale } from '../../lib/core/locale'
import { TEXT as EXAM } from '../exam/ExamCard'
import { TEXT as QUESTION } from '../exam/QuestionCard'
import type { LogItem } from './examLog'
import { type LiveQuestion, QUESTIONS } from './useExam'

/**
 * What the lesson's announcer says about the exam at the end of the conversation, in the words the exam card shows:
 * the question number, then each step of the pupil's trail, then the verdict word, and the score once it ends. A right
 * and a wrong answer differ only by that word. It never reads the question, the options or an answer.
 */
export function examAnnouncement(item: LogItem | undefined, live: LiveQuestion | null, locale: Locale): string {
  if (item?.kind !== 'exam') return ''
  const exam = EXAM[locale]
  const question = QUESTION[locale]
  if (item.result) return `${exam.result}: ${exam.score(item.result.results.filter(Boolean).length, item.result.results.length)}`
  // live.graded holds the verdict while the pupil is still scanning; it is said only once the question is saved.
  if (live?.question) return live.trail.at(-1) ?? `${question.question(live.step, QUESTIONS)}. ${exam.searching}`
  if (live) return ''
  const last = item.questions.at(-1)
  return last ? question.verdicts[last.right ? 'right' : 'wrong'] : ''
}
