import { createMcpHandler } from 'mcp-handler'
import { z } from 'zod'
import { locale, notebook, topic } from '../input'

export const maxDuration = 60

/**
 * Calls one of the app's own routes, so its validation, rate limit and fixed error messages apply to MCP clients
 * too. A streamed route answers with its last line, `{ done }` or `{ error }`.
 */
async function call(request: Request, route: string, body: unknown) {
  const response = await fetch(new URL(route, request.url), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': request.headers.get('x-forwarded-for') ?? '' },
    body: JSON.stringify(body),
  })
  const text = await response.text()
  const last = JSON.parse(text.trim().split('\n').at(-1) ?? '{}')
  const result = last.done ?? last
  return { content: [{ type: 'text' as const, text: JSON.stringify(result) }], isError: !response.ok || 'error' in last }
}

const tools = (request: Request) =>
  createMcpHandler(
    (server) => {
      server.registerTool(
        'teach',
        {
          title: 'Teach the pupil',
          description:
            "Teach a pupil one fact in your own words. The pupil knows only what was taught: pass its notebook (start with []) and keep the notebook it returns for the next call. Returns the new notebook and the pupil's reply lines.",
          inputSchema: z.object({
            topic,
            notebook,
            message: z.string().min(1).max(500),
            last: z.string().max(2000).default(''),
            turn: z.number().int().min(0).default(0),
            temperament: z.enum(['curious', 'wary', 'hasty']).default('curious'),
            locale,
          }),
        },
        (args) => call(request, '/api/turn', args),
      )
      server.registerTool(
        'seal_exam',
        {
          title: 'Seal an exam',
          description: 'Write an exam of six questions for a topic and seal it. Returns { sealed }, an encrypted string only the server can open.',
          inputSchema: z.object({ topic, round: z.number().int().min(1).max(100).default(1), locale }),
        },
        (args) => call(request, '/api/answer-key', args),
      )
      server.registerTool(
        'ask_exam_question',
        {
          title: 'Ask the pupil one exam question',
          description:
            'Ask the pupil question `index` (0 to 5) of a sealed exam. It answers only from its notebook. Returns the question, its answer and whether it was right; never a criterion or a right answer.',
          inputSchema: z.object({ sealed: z.string().max(20_000), notebook, index: z.number().int().min(0).max(5), locale }),
        },
        (args) => call(request, '/api/exam', args),
      )
    },
    { serverInfo: { name: 'pupilo', version: '1.0.0' } },
  )(request)

export { tools as GET, tools as POST, tools as DELETE }
