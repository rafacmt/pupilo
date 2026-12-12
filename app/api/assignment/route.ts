import { z } from 'zod'
import { generateAnswerKey } from '../../../lib/core/exam'
import { seal } from '../../../lib/core/seal'
import { checkLink, MaterialError, readMaterial } from '../../../lib/material'
import { answerKeySecret, line, locale, route, topic } from '../input'
import { spendRefusal } from '../spend'

export const maxDuration = 60

const create = route(z.object({ url: line(2000).trim().min(4), topic, locale }), async ({ url, topic, locale }, deadline) => {
  try {
    const link = await checkLink(url)
    const refused = await spendRefusal('assignment', locale)
    if (refused) return refused
    const material = await readMaterial(link, process.env.FIRECRAWL_API_KEY ?? '', deadline)
    const key = await generateAnswerKey(topic, [], locale, material.markdown, deadline)
    return { topic, sealed: seal(key, answerKeySecret()), questions: key.questions.map((q) => q.question) }
  } catch (error) {
    if (error instanceof MaterialError) return { problem: error.problem }
    throw error
  }
})

/**
 * Writes and seals an exam of six questions from a teacher's link, for a class assignment: the topic, the sealed
 * exam and the questions' text. The criteria stay inside the seal. The link is read again
 * from Firecrawl's cache, so the material never passes through the browser. Off, with 404, without FIRECRAWL_API_KEY.
 */
export const POST = (request: Request) =>
  process.env.FIRECRAWL_API_KEY ? create(request) : Response.json({ error: 'Leitura de links desligada.' }, { status: 404 })
