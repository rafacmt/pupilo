import { z } from 'zod'
import { searchSources } from '../../../lib/sources'
import { line, route } from '../input'

export const maxDuration = 30

const search = route(z.object({ query: line(120).trim().min(2) }), async ({ query }) => ({
  sources: await searchSources(query, process.env.FIRECRAWL_API_KEY ?? ''),
}))

/** Web search for sources. Off, and answered with 404, when FIRECRAWL_API_KEY is not set. */
export const POST = (request: Request) => (process.env.FIRECRAWL_API_KEY ? search(request) : Response.json({ error: 'Busca desligada.' }, { status: 404 }))
