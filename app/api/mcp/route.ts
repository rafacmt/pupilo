import { createMcpHandler } from 'mcp-handler'
import type { z } from 'zod'
import { answerKey, answerKeyInput } from '../answer-key/action'
import { exam, examArgs, examInput } from '../exam/action'
import { FAILED, INVALID, inTime, logged, overLimit, RATE_LIMITED } from '../input'
import { turn, turnInput } from '../turn/action'

export const maxDuration = 60

const MAX_BODY_BYTES = 128 * 1024
const teachArgs = turnInput.pick({ topic: true, notebook: true, message: true, pending: true, locale: true }).extend({
  last: turnInput.shape.last.default(''),
  turn: turnInput.shape.turn.default(0),
  temperament: turnInput.shape.temperament.default('curious'),
})
const sealArgs = answerKeyInput.omit({ previous: true })

const result = (value: unknown, isError = false) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value) }], isError })
const failure = (error: string) => result({ error }, true)

function toolInput<T>(schema: z.ZodType<T>) {
  const standard = schema['~standard']
  return {
    '~standard': {
      version: standard.version,
      vendor: standard.vendor,
      jsonSchema: standard.jsonSchema,
      validate: (value: unknown) => ({ value }),
    },
  }
}

async function call(request: Request, work: () => Promise<ReturnType<typeof result>>) {
  if (await overLimit(request)) return failure(RATE_LIMITED)
  try {
    return await inTime(work())
  } catch (error) {
    logged(request, error)
    return failure(FAILED)
  }
}

async function bounded(request: Request): Promise<Request | Response> {
  if (!request.body) return request
  const reader = request.body.getReader()
  const body = new Uint8Array(MAX_BODY_BYTES)
  let length = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (length + value.byteLength > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {})
        return Response.json({ error: INVALID }, { status: 413 })
      }
      body.set(value, length)
      length += value.byteLength
    }
  } finally {
    reader.releaseLock()
  }
  const headers = new Headers(request.headers)
  headers.delete('content-length')
  return new Request(request.url, { method: request.method, headers, body: body.subarray(0, length), signal: request.signal })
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
          inputSchema: toolInput(teachArgs),
        },
        (args) =>
          call(request, async () => {
            const input = teachArgs.safeParse(args)
            return input.success ? result(await turn(turnInput.parse(input.data))) : failure(INVALID)
          }),
      )
      server.registerTool(
        'seal_exam',
        {
          title: 'Seal an exam',
          description: 'Write an exam of six questions for a topic and seal it. Returns { sealed }, an encrypted string only the server can open.',
          inputSchema: toolInput(sealArgs),
        },
        (args) =>
          call(request, async () => {
            const input = sealArgs.safeParse(args)
            return input.success ? result(await answerKey(answerKeyInput.parse(input.data))) : failure(INVALID)
          }),
      )
      server.registerTool(
        'ask_exam_question',
        {
          title: 'Ask the pupil one exam question',
          description:
            'Ask the pupil question `index` (0 to 5) of a sealed exam. It answers only from its notebook. Returns the question, its answer and whether it was right; never a criterion or a right answer.',
          inputSchema: toolInput(examArgs),
        },
        (args) =>
          call(request, async () => {
            const parsed = examArgs.safeParse(args)
            if (!parsed.success) return failure(INVALID)
            const input = examInput.safeParse(parsed.data)
            return input.success ? result(await exam(input.data)) : failure(INVALID)
          }),
      )
    },
    { serverInfo: { name: 'pupilo', version: '1.0.0' } },
  )(request)

export async function POST(request: Request) {
  try {
    const input = await bounded(request)
    return input instanceof Response ? input : await tools(input)
  } catch (error) {
    logged(request, error)
    return Response.json({ error: FAILED }, { status: 500 })
  }
}

export { tools as GET, tools as DELETE }
