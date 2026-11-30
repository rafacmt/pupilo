import { z } from 'zod'
import { type AnswerKey, answerOne } from '../../../lib/core/exam'
import { unseal } from '../../../lib/core/seal'
import { answerKeySecret, locale, notebook, streamed } from '../input'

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

/**
 * Asks one question of a sealed exam and grades it, streaming the pupil's steps. The result carries the
 * question, the pupil's answer, right or wrong, and the notebook facts it marked and considered; never a criterion.
 */
export const POST = streamed(
  z.object({ sealed, notebook, index: z.number().int().min(0).max(5), locale }),
  async ({ sealed: key, notebook, index, locale }) => {
    const r = await answerOne(key, notebook, index, locale)
    return {
      examiner: r.question.examiner,
      question: r.question.question,
      answer: r.answer,
      right: r.right,
      marked: r.marked,
      alternatives: r.candidates.flatMap((n) => notebook.filter((f) => f.n === n).map((f) => ({ fact: n, text: f.text }))),
    }
  },
)
