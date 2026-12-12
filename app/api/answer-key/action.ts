import { z } from 'zod'
import { type AnswerKey, generateAnswerKey } from '../../../lib/core/exam'
import { preparedAnswerKey } from '../../../lib/core/prepared'
import { seal, unseal } from '../../../lib/core/seal'
import { answerKeySecret, locale, topic } from '../input'

export const answerKeyInput = z.object({
  topic,
  round: z.number().int().min(1).max(100).default(1),
  previous: z.array(z.string().max(20_000)).max(20).default([]),
  locale,
})

/**
 * Seals an exam for a topic: the hand-written one in the first round when there is one and the pupil speaks
 * Portuguese, the language it is written in; a generated one, in the pupil's language, otherwise.
 * `previous` holds the sealed exams of earlier rounds; they are opened here, their questions are kept out of the
 * new exam, and nothing of them goes back to the browser.
 */
export async function answerKey({ topic, round, previous, locale }: z.output<typeof answerKeyInput>) {
  const asked = previous.flatMap((sealed) => unseal<AnswerKey>(sealed, answerKeySecret()).questions.map((q) => q.question))
  return {
    sealed: seal((round === 1 && locale === 'pt' && preparedAnswerKey(topic)) || (await generateAnswerKey(topic, asked, locale)), answerKeySecret()),
  }
}
