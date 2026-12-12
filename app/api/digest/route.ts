import { Resend } from 'resend'
import { z } from 'zod'
import { type ClassOverview, digestOf, renderDigest } from '../../../lib/digest'
import { locale, route } from '../input'

export const maxDuration = 60

const FROM = 'Pupilo <turma@usepupilo.com>'
const REPLY_TO = 'tech@usepupilo.com'
const PANEL = 'https://usepupilo.com/escola'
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
  to: z.email().max(254),
  classId: z.uuid(),
  token: z
    .string()
    .min(20)
    .max(4096)
    .regex(/^[\w-]+\.[\w-]+\.[\w-]+$/),
  locale,
})

const send = route(input, async ({ to, classId, token, locale }) => {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''
  const answer = await fetch(`${base}/rest/v1/rpc/class_overview`, {
    method: 'POST',
    headers: { apikey: key, authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_class: classId }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!answer.ok) throw new Error('overview')
  const overview = (await answer.json()) as ClassOverview
  if (!spendSend(classId)) return { sent: false, wait: true }
  const email = renderDigest(digestOf(overview), PANEL, locale)
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: FROM, to, replyTo: REPLY_TO, ...email })
  if (error) throw new Error('resend')
  return { sent: true }
})

/**
 * Sends the teacher the summary of one of their classes. The class is read from Supabase with the teacher's own
 * session, so only its teacher can send it, and the e-mail is built here from class numbers and question text only:
 * no student's name.
 * Off, and answered with 404, until Resend and Supabase are configured.
 */
export async function POST(request: Request) {
  if (!process.env.RESEND_API_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    return Response.json({ error: 'Envio desligado.' }, { status: 404 })
  return send(request)
}
