import { expect, it, vi } from 'vitest'
import { report } from '../../../lib/core/steps'
import { teach } from '../../../lib/core/turn'
import { POST } from './route'

vi.mock('../../../lib/core/turn', () => ({ teach: vi.fn() }))
const taught = vi.mocked(teach)

const body = { topic: 'Lua', notebook: [], message: 'A Lua reflete a luz do Sol.', last: '', turn: 1, temperament: 'curious' }
const post = (b: unknown) => new Request('http://test/api/turn', { method: 'POST', headers: { 'x-forwarded-for': '10.2.0.1' }, body: JSON.stringify(b) })
const lines = async (response: Response) =>
  (await response.text())
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l))

const fact = { n: 1, text: body.message }
const turn = {
  notebook: [fact],
  added: [1],
  removed: false,
  conflict: null,
  move: 'repeat' as const,
  verdict: null,
  lines: [{ text: 'Ah, entendi!', fact: null }],
}

it('streams each finished step, then the turn with the character events', async () => {
  taught.mockImplementation(async () => {
    report({ kind: 'noted', added: [1], removed: false, conflict: false, notebook: [fact] })
    report({ kind: 'wrote', asking: false })
    return turn
  })
  expect(await lines(await POST(post(body)))).toEqual([
    { step: { kind: 'noted', added: [1], removed: false, conflict: false, notebook: [fact] } },
    { step: { kind: 'wrote', asking: false } },
    { done: { notebook: [fact], added: [1], move: 'repeat', lines: turn.lines, events: ['fact.added'] } },
  ])
})

it('keeps the old notebook when the new one would not fit', async () => {
  const full = Array.from({ length: 41 }, (_, i) => ({ n: i + 1, text: 'fato' }))
  taught.mockResolvedValue({ ...turn, notebook: full, added: [41], lines: [] })
  const [result] = (await lines(await POST(post(body)))).map((l) => l.done)
  expect(result.notebook).toEqual([])
  expect(result.events).toEqual(['message.unclear'])
})

it('ends the stream with the fixed message when the turn fails', async () => {
  taught.mockRejectedValue(new Error('criterion: segredo'))
  const text = await (await POST(post(body))).text()
  expect(JSON.parse(text)).toEqual({ error: 'Não deu certo agora. Tente de novo.' })
  expect(text).not.toContain('segredo')
})

it('still rejects invalid input before streaming', async () => expect((await POST(post({ topic: 'x' }))).status).toBe(400))

it('passes whether an exam doubt is open to the turn, off unless the room says so', async () => {
  taught.mockResolvedValue(turn)
  await lines(await POST(post(body)))
  expect(taught.mock.calls[0].at(-1)).toBe(false)
  await lines(await POST(post({ ...body, doubt: true })))
  expect(taught.mock.calls[1].at(-1)).toBe(true)
})
