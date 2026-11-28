import { z } from 'zod'
import { type AnswerKey, generateAnswerKey } from '../../../lib/core/exam'
import { preparedAnswerKey } from '../../../lib/core/prepared'
import { seal, unseal } from '../../../lib/core/seal'
import { answerKeySecret, route, topic } from '../input'

export const maxDuration = 60

/**
 * Seals an exam for a topic: the hand-written one in the first round when there is one, a generated one otherwise.
 * `previous` holds the sealed exams of earlier rounds; they are opened here, their questions are kept out of the
 * new exam, and nothing of them goes back to the browser.
 */
export const POST = route(
  z.object({ topic, round: z.number().int().min(1).max(100).default(1), previous: z.array(z.string().max(20_000)).max(20).default([]) }),
  async ({ topic, round, previous }) => {
    const asked = previous.flatMap((sealed) => unseal<AnswerKey>(sealed, answerKeySecret()).questions.map((q) => q.question))
    return { sealed: seal((round === 1 && preparedAnswerKey(topic)) || (await generateAnswerKey(topic, asked)), answerKeySecret()) }
  },
)
