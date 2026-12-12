import { z } from 'zod'
import { type AnswerKey, answerOne } from '../../../lib/core/exam'
import { receipt } from '../../../lib/core/receipt'
import { unseal } from '../../../lib/core/seal'
import { answerKeySecret, locale, notebook } from '../input'

export const examArgs = z.object({
  sealed: z.string().max(20_000),
  notebook,
  index: z.number().int().min(0).max(5),
  locale,
})

export const examInput = examArgs.extend({
  sealed: examArgs.shape.sealed.transform((s, ctx) => {
    try {
      return unseal<AnswerKey>(s, answerKeySecret())
    } catch {
      ctx.addIssue({ code: 'custom', message: 'invalid seal' })
      return z.NEVER
    }
  }),
  escola: z.object({ pupil: z.uuid(), round: z.number().int().min(1).max(100) }).optional(),
})

const RECEIPT_SECRET = process.env.ESCOLA_RECEIPT_SECRET

/**
 * Asks one question of a sealed exam and grades it, streaming the pupil's steps. The result carries the
 * question, the pupil's answer, right or wrong, and the notebook facts it marked and considered; never a criterion.
 * With `escola`, the pupil's row in a Pupilo Escola class, it also carries the receipt `record_exam` checks.
 */
export async function exam({ sealed: key, notebook, index, locale, escola }: z.output<typeof examInput>) {
  const r = await answerOne(key, notebook, index, locale)
  const abstained = !r.right && r.marked.length === 0
  return {
    ...(escola && RECEIPT_SECRET && /^[0-9a-f]{64}$/i.test(RECEIPT_SECRET)
      ? { receipt: receipt(RECEIPT_SECRET, escola.pupil, escola.round, index + 1, r.right, abstained) }
      : {}),
    examiner: r.question.examiner,
    question: r.question.question,
    answer: r.answer,
    right: r.right,
    marked: r.marked,
    alternatives: r.candidates.flatMap((n) => notebook.filter((f) => f.n === n).map((f) => ({ fact: n, text: f.text }))),
  }
}
