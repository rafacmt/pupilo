import { z } from 'zod'
import { searchSources } from '../../../lib/sources'
import { line, locale, route, topic } from '../input'

export const maxDuration = 30

const search = route(z.object({ query: line(120).trim().min(2), topic: topic.optional(), locale }), async ({ query, topic, locale }) => ({
  sources: await searchSources(query, topic, locale, process.env.FIRECRAWL_API_KEY ?? ''),
}))

/** Web search for sources. Off, and answered with 404, when FIRECRAWL_API_KEY is not set. */
export const POST = (request: Request) => (process.env.FIRECRAWL_API_KEY ? search(request) : Response.json({ error: 'Busca desligada.' }, { status: 404 }))
