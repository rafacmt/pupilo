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
const post = (ip: string, body: unknown) =>
  new Request('http://test/api/digest', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(body) })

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
  expect((await POST(post('10.2.0.2', { to: 'not an email', classId: CLASS, token: TOKEN }))).status).toBe(400)
})

it("reads the class with the teacher's session and sends the summary", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ class: { name: '7º A', subject: 'Ciências' }, assignments: [], students: [], gaps: [] }))
  vi.stubGlobal('fetch', fetch)
  const answer = await POST(post('10.2.0.3', { to: 'prof@example.com', classId: CLASS, token: TOKEN }))
  expect(await answer.json()).toEqual({ sent: true })
  expect(fetch.mock.calls[0][0]).toBe('https://db.test/rest/v1/rpc/class_overview')
  expect(fetch.mock.calls[0][1].headers.authorization).toBe(`Bearer ${TOKEN}`)
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ p_class: CLASS })
  expect(send.mock.calls[0][0]).toMatchObject({
    from: 'Pupilo <turma@usepupilo.com>',
    to: 'prof@example.com',
    replyTo: 'tech@usepupilo.com',
    subject: 'Resumo da turma 7º A',
  })
})

it('sends nothing for a class that is not the caller’s', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ message: 'no' }, { status: 403 })))
  expect((await POST(post('10.2.0.4', { to: 'prof@example.com', classId: CLASS, token: TOKEN }))).status).toBe(500)
  expect(send).not.toHaveBeenCalled()
})

it('allows three sends per class every ten minutes, counted after the class is read', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async () => Response.json({ class: { name: 'A' }, assignments: [], students: [], gaps: [] })),
  )
  const statuses = []
  const other = '9e1c2c39-9f0e-4b51-9a3c-3f8b1a7c2e11'
  for (let i = 0; i < 4; i++) statuses.push(await (await POST(post(`10.2.1.${i}`, { to: 'prof@example.com', classId: other, token: TOKEN }))).json())
  expect(statuses).toEqual([{ sent: true }, { sent: true }, { sent: true }, { sent: false, wait: true }])
  expect(send).toHaveBeenCalledTimes(3)
})
