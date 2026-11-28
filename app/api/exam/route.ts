import { z } from 'zod'
import { type AnswerKey, doubt, takeExam } from '../../../lib/core/exam'
import { unseal } from '../../../lib/core/seal'
import { answerKeySecret, notebook, route } from '../input'

export const maxDuration = 60

const sealed = z
  .string()
  .max(20_000)
  .transform((s, ctx) => {
    try {
      return unseal<AnswerKey>(s, answerKeySecret())
    } catch {
      ctx.addIssue({ code: 'custom', message: 'invalid seal' })
      return z.NEVER
    }
  })

/** Grades the exam. The response carries each question, the pupil's answer and right or wrong, never a criterion. */
export const POST = route(z.object({ sealed, notebook }), async ({ sealed: key, notebook }) => {
  const results = await takeExam(key, notebook)
  return {
    results: results.map((r) => ({ examiner: r.question.examiner, question: r.question.question, answer: r.answer, right: r.right })),
    doubts: results.filter((r) => !r.right).map(doubt),
  }
})
