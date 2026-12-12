import { z } from 'zod'
import { NOTEBOOK_LIMIT } from '../../lib/core/notebook'
import { withSteps } from '../../lib/core/steps'
import { isObscene } from '../../lib/topic'

export const line = (max: number) =>
  z
    .string()
    .max(max)
    .regex(/^[^\r\n]*$/)
/** A pupil's topic. An obscene one is refused here, so no route works for it. */
export const topic = line(80)
  .trim()
  .min(1)
  .refine((t) => !isObscene(t))
const from = z.array(z.number().int().positive()).min(1).max(3)
export const notebook = z.array(z.object({ n: z.number().int().positive(), text: line(300).min(1), from: from.optional() })).max(NOTEBOOK_LIMIT)
export const guess = z.object({ text: line(300).min(1), from })
/** The language the pupil speaks and writes in. A client from before there were two sends none: Portuguese. */
export const locale = z.enum(['pt', 'en']).default('pt')

const DEADLINE_MS = 55_000
const LIMIT_PER_MINUTE = 30
const seen = new Map<string, number[]>()

/** A small per-instance limit, so one client cannot spend the model budget in a loop. */
function overLimit(request: Request): boolean {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  const now = Date.now()
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < 60_000)
  recent.push(now)
  seen.set(ip, recent)
  return recent.length > LIMIT_PER_MINUTE
}

const FAILED = 'Não deu certo agora. Tente de novo.'
const INVALID = 'Pedido inválido.'
// The largest schema allows 20 prior exam keys of 20,000 code units, at up to 6 JSON bytes per unit.
const MAX_BODY_BYTES = 2.5 * 1024 * 1024
const BODY_TOO_LARGE = Symbol()

async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return BODY_TOO_LARGE
  if (!request.body) return null
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let json = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return JSON.parse(json + decoder.decode())
      bytes += value.byteLength
      if (bytes > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => undefined)
        return BODY_TOO_LARGE
      }
      json += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }
}

async function accept<T>(request: Request, input: z.ZodType<T>): Promise<{ data: T } | Response> {
  if (overLimit(request)) return Response.json({ error: 'Muitos pedidos. Espere um minuto.' }, { status: 429 })
  const body = await readJson(request).catch(() => null)
  if (body === BODY_TOO_LARGE) return Response.json({ error: INVALID }, { status: 413 })
  const parsed = input.safeParse(body)
  return parsed.success ? { data: parsed.data } : Response.json({ error: INVALID }, { status: 400 })
}

async function inTime<T>(work: Promise<T>, deadline = Date.now() + DEADLINE_MS): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('deadline')), deadline - Date.now())
  })
  try {
    return await Promise.race([work, late])
  } finally {
    clearTimeout(timer)
  }
}

const logged = (request: Request, error: unknown) => console.error(new URL(request.url).pathname, error instanceof Error ? error.name : typeof error)

/**
 * Wraps a stateless JSON route: validates the body, limits the rate and the time, and answers any failure
 * with a fixed message. Error details are logged by name only, so nothing from an answer key reaches a client or a log.
 * A handler may return a Response to set its own status.
 */
export function route<T>(input: z.ZodType<T>, handle: (data: T, deadline: number) => Promise<unknown>) {
  return async (request: Request) => {
    const accepted = await accept(request, input)
    if (accepted instanceof Response) return accepted
    const deadline = Date.now() + DEADLINE_MS
    try {
      const result = await inTime(handle(accepted.data, deadline), deadline)
      return result instanceof Response ? result : Response.json(result)
    } catch (error) {
      logged(request, error)
      return Response.json({ error: FAILED }, { status: 500 })
    }
  }
}

/**
 * Like `route`, but streams newline-delimited JSON while the pipeline works: one `{ step }` line for each
 * stage as it finishes, then `{ done }` with the result, or `{ error }` with the fixed message.
 */
export function streamed<T>(input: z.ZodType<T>, handle: (data: T) => Promise<unknown>) {
  return async (request: Request) => {
    const accepted = await accept(request, input)
    if (accepted instanceof Response) return accepted
    const encoder = new TextEncoder()
    const body = new ReadableStream({
      async start(controller) {
        const send = (value: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`))
        try {
          send({
            done: await inTime(
              withSteps(
                (step) => send({ step }),
                () => handle(accepted.data),
              ),
            ),
          })
        } catch (error) {
          logged(request, error)
          send({ error: FAILED })
        } finally {
          controller.close()
        }
      },
    })
    return new Response(body, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' } })
  }
}

/** The secret that seals answer keys. Read on each request so a missing variable fails the request, not the build. */
export function answerKeySecret(): string {
  const secret = process.env.ANSWER_KEY_SECRET
  if (!secret || !/^[0-9a-f]{64}$/i.test(secret)) throw new Error('ANSWER_KEY_SECRET must be 32 bytes in hex')
  return secret
}
