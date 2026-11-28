import { expect, it, vi } from 'vitest'
import { teach } from '../../../lib/core/turn'
import { POST } from './route'

vi.mock('../../../lib/core/turn', () => ({ teach: vi.fn() }))
const taught = vi.mocked(teach)

const body = { topic: 'Lua', notebook: [], message: 'A Lua reflete a luz do Sol.', last: '', turn: 1, temperament: 'curious' }
const post = (b: unknown) => new Request('http://test/api/turn', { method: 'POST', body: JSON.stringify(b) })

it('returns the new notebook, the lines and the character events', async () => {
  taught.mockResolvedValue({
    notebook: [{ n: 1, text: body.message }],
    added: [1],
    removed: false,
    conflict: null,
    move: 'repeat',
    verdict: null,
    lines: [{ text: 'Ah, entendi!', fact: null }],
  })
  const result = await (await POST(post(body))).json()
  expect(result).toEqual({
    notebook: [{ n: 1, text: body.message }],
    added: [1],
    move: 'repeat',
    lines: [{ text: 'Ah, entendi!', fact: null }],
    events: ['fact.added'],
  })
})

it('keeps the old notebook when the new one would not fit', async () => {
  const full = Array.from({ length: 41 }, (_, i) => ({ n: i + 1, text: 'fato' }))
  taught.mockResolvedValue({ notebook: full, added: [41], removed: false, conflict: null, move: 'repeat', verdict: null, lines: [] })
  const result = await (await POST(post(body))).json()
  expect(result.notebook).toEqual([])
  expect(result.events).toEqual(['message.unclear'])
})
