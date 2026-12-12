import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { POST } from './route'

beforeEach(() => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://db.test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const CLASS = '7f1c2a4e-1b2c-4d3e-8f90-123456789abc'
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.teacher.session'
const post = (ip: string, token: string | undefined = TOKEN) =>
  new Request('http://test/api/escola/sources', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip, ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ classId: CLASS }),
  })

const OVERVIEW = {
  assignments: [{ id: 'a1', topic: 'Fotossíntese' }],
  students: [{ name: 'Ana' }],
  gaps: [{ assignment_id: 'a1', question_no: 3, question: 'Que gás a planta solta durante a fotossíntese?', missed: 6, answered: 8 }],
}
const PUPILS = [{ assignment_id: 'a1', facts: [{ text: 'A fotossíntese solta gás carbônico.' }], attempts: [{ round: 1, question_no: 3, accepted: false }] }]
const PAGE = { title: 'Fotossíntese', url: 'https://pt.wikipedia.org/wiki/Fotoss%C3%ADntese', description: 'A planta solta oxigênio na fotossíntese.' }

function backend(cache: unknown[] = []) {
  return vi.fn(async (url: string, init: RequestInit) => {
    if (new URL(url).hostname === 'api.firecrawl.dev') return Response.json({ data: { web: [PAGE] } })
    if (url.endsWith('rpc/class_overview')) return Response.json(OVERVIEW)
    if (url.includes('/pupils?')) return Response.json(PUPILS)
    if (url.includes('/insights?')) return Response.json(cache)
    if (url.endsWith('/insights') && init.method === 'POST') return new Response(null, { status: 201 })
    return new Response(null, { status: 500 })
  })
}

it('is off without the search or the class backend', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', '')
  expect((await POST(post('10.2.0.1'))).status).toBe(404)
})

it('asks for the teacher session', async () => {
  expect((await POST(post('10.2.0.2', ''))).status).toBe(401)
})

it('sends only the question and the topic to the search, and keeps the result for the class', async () => {
  const fetch = backend()
  vi.stubGlobal('fetch', fetch)
  const body = await (await POST(post('10.2.0.3'))).json()
  expect(body.gaps[0]).toMatchObject({
    question_no: 3,
    facts: [{ text: 'A fotossíntese solta gás carbônico.', pupils: 1 }],
    sources: [{ title: 'Fotossíntese', url: PAGE.url }],
  })
  const search = fetch.mock.calls.find(([url]) => new URL(url).hostname === 'api.firecrawl.dev')
  const query = JSON.parse(search?.[1].body as string)
  expect(query.query).toBe('Que gás a planta solta durante a fotossíntese?')
  expect(JSON.stringify(query)).not.toMatch(/Ana|carbônico/)
  for (const [, init] of fetch.mock.calls.filter(([url]) => new URL(url).origin === 'https://db.test'))
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${TOKEN}`)
  const kept = fetch.mock.calls.find(([url, init]) => url.endsWith('/insights') && init.method === 'POST')
  expect(JSON.parse(kept?.[1].body as string)).toMatchObject({
    class_id: CLASS,
    kind: 'gap',
    payload: { question_no: 3, topic: 'Fotossíntese', locale: 'pt' },
  })
})

it('answers from the class insights when the question was searched in the last day', async () => {
  const fetch = backend([
    {
      assignment_id: 'a1',
      created_at: new Date().toISOString(),
      payload: {
        question_no: 3,
        question: OVERVIEW.gaps[0].question,
        topic: 'Fotossíntese',
        locale: 'pt',
        sources: [{ title: 'Guardada', url: PAGE.url, snippet: '' }],
      },
    },
  ])
  vi.stubGlobal('fetch', fetch)
  const body = await (await POST(post('10.2.0.4'))).json()
  expect(body.gaps[0].sources[0].title).toBe('Guardada')
  expect(fetch.mock.calls.some(([url]) => new URL(url).hostname === 'api.firecrawl.dev')).toBe(false)
})

it('refuses a class the session does not teach without saying why', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ message: 'Only the class teacher' }, { status: 400 })),
  )
  const response = await POST(post('10.2.0.5'))
  expect(response.status).toBe(500)
  expect(await response.json()).toEqual({ error: 'Não deu certo agora. Tente de novo.' })
})
