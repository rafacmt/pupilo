import { z } from 'zod'
import { NOTEBOOK_LIMIT } from '../../lib/core/notebook'
import { withSteps } from '../../lib/core/steps'
import { isObscene } from '../../lib/topic'
import { sharedAllows } from './limit'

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
const LIMIT_PER_MINUTE = 120
const seen = new Map<string, number[]>()

/**
 * Limits each client to 120 requests a minute, so one client cannot spend the model budget in a loop: first in this
 * instance's memory, which costs nothing, then in the database, which every instance shares (`sharedAllows`).
 */
export async function overLimit(request: Request): Promise<boolean> {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  const now = Date.now()
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < 60_000)
  recent.push(now)
  seen.set(ip, recent)
  return recent.length > LIMIT_PER_MINUTE || !(await sharedAllows(ip, LIMIT_PER_MINUTE))
}

export const FAILED = 'Não deu certo agora. Tente de novo.'
export const RATE_LIMITED = 'Muitos pedidos. Espere um minuto.'
export const INVALID = 'Pedido inválido.'

async function accept<T>(request: Request, input: z.ZodType<T>): Promise<{ data: T } | Response> {
  if (await overLimit(request)) return Response.json({ error: RATE_LIMITED }, { status: 429 })
  const parsed = input.safeParse(await request.json().catch(() => null))
  return parsed.success ? { data: parsed.data } : Response.json({ error: INVALID }, { status: 400 })
}

export async function inTime<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('deadline')), DEADLINE_MS)
  })
  try {
    return await Promise.race([work, late])
  } finally {
    clearTimeout(timer)
  }
}

export const logged = (request: Request, error: unknown) => console.error(new URL(request.url).pathname, error instanceof Error ? error.name : typeof error)

/**
 * Wraps a stateless JSON route: validates the body, limits the rate and the time, and answers any failure
 * with a fixed message. Error details are logged by name only, so nothing from an answer key reaches a client or a log.
 */
export function route<T>(input: z.ZodType<T>, handle: (data: T) => Promise<unknown>) {
  return async (request: Request) => {
    const accepted = await accept(request, input)
    if (accepted instanceof Response) return accepted
    try {
      return Response.json(await inTime(handle(accepted.data)))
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
