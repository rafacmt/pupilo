import { z } from 'zod'
import { generateAnswerKey } from '../../../lib/core/exam'
import { preparedAnswerKey } from '../../../lib/core/prepared'
import { seal } from '../../../lib/core/seal'
import { answerKeySecret, route, topic } from '../input'

export const maxDuration = 60

export const POST = route(z.object({ topic }), async ({ topic }) => ({
  sealed: seal(preparedAnswerKey(topic) ?? (await generateAnswerKey(topic)), answerKeySecret()),
}))
