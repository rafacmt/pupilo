import { z } from 'zod'
import { generateAnswerKey } from '../../../lib/core/exam'
import { preparedAnswerKey } from '../../../lib/core/prepared'
import { seal } from '../../../lib/core/seal'
import { answerKeySecret, route, topic } from '../input'

export const maxDuration = 60

/** Seals an exam for a topic: the hand-written one in the first round when there is one, a generated one otherwise. */
export const POST = route(z.object({ topic, round: z.number().int().min(1).max(100).default(1) }), async ({ topic, round }) => ({
  sealed: seal((round === 1 && preparedAnswerKey(topic)) || (await generateAnswerKey(topic)), answerKeySecret()),
}))
