import { z } from 'zod'

export const line = (max: number) =>
  z
    .string()
    .max(max)
    .regex(/^[^\r\n]*$/)
export const topic = line(80).trim().min(1)
const from = z.array(z.number().int().positive()).min(1).max(3)
export const notebook = z.array(z.object({ n: z.number().int().positive(), text: line(300).min(1), from: from.optional() })).max(40)
export const guess = z.object({ text: line(300).min(1), from })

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

/**
 * Wraps a stateless JSON route: validates the body, limits the rate and the time, and answers any failure
 * with a fixed message. Error details are logged by name only, so nothing from an answer key reaches a client or a log.
 */
export function route<T>(input: z.ZodType<T>, handle: (data: T) => Promise<unknown>) {
  return async (request: Request) => {
    if (overLimit(request)) return Response.json({ error: 'Muitos pedidos. Espere um minuto.' }, { status: 429 })
    const data = input.safeParse(await request.json().catch(() => null))
    if (!data.success) return Response.json({ error: 'Pedido inválido.' }, { status: 400 })
    let timer: NodeJS.Timeout | undefined
    try {
      const late = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('deadline')), DEADLINE_MS)
      })
      return Response.json(await Promise.race([handle(data.data), late]))
    } catch (error) {
      console.error(new URL(request.url).pathname, error instanceof Error ? error.name : typeof error)
      return Response.json({ error: 'Não deu certo agora. Tente de novo.' }, { status: 500 })
    } finally {
      clearTimeout(timer)
    }
  }
}

/** The secret that seals answer keys. Read on each request so a missing variable fails the request, not the build. */
export function answerKeySecret(): string {
  const secret = process.env.ANSWER_KEY_SECRET
  if (!secret || !/^[0-9a-f]{64}$/i.test(secret)) throw new Error('ANSWER_KEY_SECRET must be 32 bytes in hex')
  return secret
}
