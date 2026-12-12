import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const send = vi.fn()
vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))
const { POST } = await import('./route')

const CLASS = '7d1c2c39-9f0e-4b51-9a3c-3f8b1a7c2e10'
const TOKEN = 'aaaaaaaaaa.bbbbbbbbbb.cccccccccc'
const TEACHER = 'af7dd2b1-815a-4212-985a-ad5233b8d8e3'
const COORDINATOR = '84d10df5-4774-404a-82c9-369482c82d98'
const ACCOUNT = { email: 'prof@example.com', email_confirmed_at: '2026-12-12T12:00:00Z', is_anonymous: false }
const post = (ip: string, body: unknown) =>
  new Request('http://test/api/digest', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(body) })
const teacherRequests = (
  userId = TEACHER,
  overview = () => Response.json({ class: { name: '7º A', subject: 'Ciências' }, assignments: [], students: [], gaps: [] }),
  account: Partial<typeof ACCOUNT> = {},
) =>
  vi.fn((url: string, _init: RequestInit) => {
    if (url.endsWith('/rpc/class_overview')) return Promise.resolve(overview())
    if (url.includes('/rest/v1/classes?')) return Promise.resolve(Response.json([{ teacher_id: TEACHER }]))
    if (url.endsWith('/auth/v1/user')) return Promise.resolve(Response.json({ id: userId, ...ACCOUNT, ...account }))
    throw new Error('Unexpected URL')
  })

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 're_test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://db.test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
  send.mockReset().mockResolvedValue({ data: { id: 'e1' }, error: null })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('is off without a Resend key', async () => {
  vi.stubEnv('RESEND_API_KEY', '')
  expect((await POST(post('10.2.0.1', { to: 'prof@example.com', classId: CLASS, token: TOKEN }))).status).toBe(404)
})

it('refuses an address that is not an e-mail', async () => {
  vi.stubGlobal('fetch', teacherRequests(TEACHER, undefined, { email: 'not an email' }))
  expect((await POST(post('10.2.0.2', { classId: CLASS, token: TOKEN }))).status).toBe(500)
  expect(send).not.toHaveBeenCalled()
})

it("reads the class with the teacher's session and sends the summary", async () => {
  const fetch = teacherRequests()
  vi.stubGlobal('fetch', fetch)
  const answer = await POST(post('10.2.0.3', { to: 'other@example.com', classId: CLASS, token: TOKEN }))
  expect(await answer.json()).toEqual({ sent: true })
  expect(fetch.mock.calls[0][0]).toBe('https://db.test/rest/v1/rpc/class_overview')
  expect(new Headers(fetch.mock.calls[0][1].headers).get('authorization')).toBe(`Bearer ${TOKEN}`)
  expect(JSON.parse(String(fetch.mock.calls[0][1].body))).toEqual({ p_class: CLASS })
  expect(fetch.mock.calls[1][0]).toBe(`https://db.test/rest/v1/classes?select=teacher_id&id=eq.${CLASS}`)
  expect(fetch.mock.calls[2][0]).toBe('https://db.test/auth/v1/user')
  for (const [, init] of fetch.mock.calls) {
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${TOKEN}`)
    expect(init.signal).toBeInstanceOf(AbortSignal)
  }
  expect(send.mock.calls[0][0]).toMatchObject({
    from: 'Pupilo <turma@usepupilo.com>',
    to: 'prof@example.com',
    replyTo: 'tech@usepupilo.com',
    subject: 'Resumo da turma 7º A',
    html: expect.stringContaining('href="https://escola.usepupilo.com"'),
  })
  expect(send.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
})

it('sends nothing for a class that is not the caller’s', async () => {
  vi.stubGlobal(
    'fetch',
    teacherRequests(TEACHER, () => Response.json({ message: 'no' }, { status: 403 })),
  )
  expect((await POST(post('10.2.0.4', { to: 'prof@example.com', classId: CLASS, token: TOKEN }))).status).toBe(500)
  expect(send).not.toHaveBeenCalled()
})

it('does not send when a coordinator can read the overview but does not own the class', async () => {
  vi.stubGlobal('fetch', teacherRequests(COORDINATOR))
  expect((await POST(post('10.2.0.6', { to: 'prof@example.com', classId: CLASS, token: TOKEN }))).status).toBe(500)
  expect(send).not.toHaveBeenCalled()
})

it('does not send for an anonymous class owner', async () => {
  vi.stubGlobal('fetch', teacherRequests(TEACHER, undefined, { is_anonymous: true }))
  expect((await POST(post('10.2.0.7', { classId: CLASS, token: TOKEN }))).status).toBe(500)
  expect(send).not.toHaveBeenCalled()
})

it('does not send when the class owner’s e-mail is unconfirmed', async () => {
  vi.stubGlobal('fetch', teacherRequests(TEACHER, undefined, { email_confirmed_at: undefined }))
  expect((await POST(post('10.2.0.8', { classId: CLASS, token: TOKEN }))).status).toBe(500)
  expect(send).not.toHaveBeenCalled()
})

it('strips newlines and control characters from the e-mail subject', async () => {
  vi.stubGlobal(
    'fetch',
    teacherRequests(TEACHER, () => Response.json({ class: { name: '7º\r\n \tA\u0000\u007f\u0085\u2028\u2029' }, assignments: [], students: [], gaps: [] })),
  )
  const answer = await POST(post('10.2.0.9', { classId: CLASS, token: TOKEN, locale: 'en' }))
  expect(await answer.json()).toEqual({ sent: true })
  expect(send.mock.calls[0][0].subject).toBe('Class summary: 7º A')
})

it('allows three sends per class every ten minutes, counted after the class is read', async () => {
  const statuses = []
  const other = '9e1c2c39-9f0e-4b51-9a3c-3f8b1a7c2e11'
  vi.stubGlobal('fetch', teacherRequests(COORDINATOR))
  expect((await POST(post('10.2.1.0', { to: 'prof@example.com', classId: other, token: TOKEN }))).status).toBe(500)
  vi.stubGlobal('fetch', teacherRequests())
  for (let i = 0; i < 4; i++) {
    const classId = i === 3 ? other.toUpperCase() : other
    statuses.push(await (await POST(post(`10.2.1.${i}`, { to: 'prof@example.com', classId, token: TOKEN }))).json())
  }
  expect(statuses).toEqual([{ sent: true }, { sent: true }, { sent: true }, { sent: false, wait: true }])
  expect(send).toHaveBeenCalledTimes(3)
})
