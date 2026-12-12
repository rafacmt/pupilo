import { Resend } from 'resend'
import { z } from 'zod'
import { type ClassOverview, digestOf, renderDigest } from '../../../lib/digest'
import { locale, route } from '../input'

export const maxDuration = 60

const FROM = 'Pupilo <turma@usepupilo.com>'
const REPLY_TO = 'tech@usepupilo.com'
const PANEL = 'https://escola.usepupilo.com'
const SENDS = 3
const WINDOW_MS = 10 * 60_000
const sent = new Map<string, number[]>()

/** Three e-mails per class every ten minutes, counted only once the caller is known to be its teacher. */
function spendSend(classId: string): boolean {
  const now = Date.now()
  const recent = (sent.get(classId) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= SENDS) return false
  recent.push(now)
  sent.set(classId, recent)
  return true
}

const input = z.object({
  classId: z.uuid().toLowerCase(),
  token: z
    .string()
    .min(20)
    .max(4096)
    .regex(/^[\w-]+\.[\w-]+\.[\w-]+$/),
  locale,
})

const classOwners = z.array(z.object({ teacher_id: z.uuid() })).length(1)
const session = z.object({
  id: z.uuid(),
  is_anonymous: z.boolean().optional(),
  email: z.email().max(254),
  email_confirmed_at: z.string().min(1),
})

const send = route(input, async ({ classId, token, locale }) => {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''
  const headers = { apikey: key, authorization: `Bearer ${token}` }
  const signal = AbortSignal.timeout(10_000)
  const [answer, classAnswer, userAnswer] = await Promise.all([
    fetch(`${base}/rest/v1/rpc/class_overview`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ p_class: classId }),
      signal,
    }),
    fetch(`${base}/rest/v1/classes?select=teacher_id&id=eq.${classId}`, { headers, signal }),
    fetch(`${base}/auth/v1/user`, { headers, signal }),
  ])
  if (!answer.ok || !classAnswer.ok || !userAnswer.ok) throw new Error('overview')
  const [classOwner] = classOwners.parse(await classAnswer.json())
  const user = session.parse(await userAnswer.json())
  if (user.is_anonymous || classOwner.teacher_id !== user.id) throw new Error('overview')
  const overview = (await answer.json()) as ClassOverview
  if (!spendSend(classId)) return { sent: false, wait: true }
  const email = renderDigest(digestOf(overview), PANEL, locale)
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send(
    { from: FROM, to: user.email, replyTo: REPLY_TO, ...email },
    { signal: AbortSignal.timeout(10_000) },
  )
  if (error) throw new Error('resend')
  return { sent: true }
})

/**
 * Sends the class owner an aggregate summary with no student names.
 * Off, and answered with 404, until Resend and Supabase are configured.
 */
export async function POST(request: Request) {
  if (!process.env.RESEND_API_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    return Response.json({ error: 'Envio desligado.' }, { status: 404 })
  return send(request)
}
