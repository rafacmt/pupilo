import { z } from 'zod'
import { topicOf } from '../../../lib/core/exam'
import { MaterialError, readMaterial } from '../../../lib/material'
import { line, locale, route } from '../input'
import { spendRefusal } from '../spend'

export const maxDuration = 60

const read = route(z.object({ url: line(2000).trim().min(4), locale }), async ({ url, locale }, deadline) => {
  const refused = await spendRefusal('material', locale)
  if (refused) return refused
  try {
    const material = await readMaterial(url, process.env.FIRECRAWL_API_KEY ?? '', deadline)
    return { title: material.title, words: material.words, pdf: material.pdf, topic: await topicOf(material.markdown, locale) }
  } catch (error) {
    if (error instanceof MaterialError) return { problem: error.problem }
    throw error
  }
})

/**
 * Reads a teacher's link, a page or a PDF, with Firecrawl and suggests the topic of an exam on it. Answers the
 * material's title, length and kind, never its text. Off, and answered with 404, when FIRECRAWL_API_KEY is not set.
 */
export const POST = (request: Request) =>
  process.env.FIRECRAWL_API_KEY ? read(request) : Response.json({ error: 'Leitura de links desligada.' }, { status: 404 })
