import { expect, it, vi } from 'vitest'
import { note } from '../../../lib/core/note'
import { POST } from './route'

vi.mock('../../../lib/core/note', () => ({ note: vi.fn() }))
const noted = vi.mocked(note)

const post = (body: unknown) => new Request('http://test/api/notes', { method: 'POST', headers: { 'x-forwarded-for': '10.5.0.1' }, body: JSON.stringify(body) })

it('notes what the pupil already knows as prior facts', async () => {
  noted.mockResolvedValue({ notebook: [{ n: 1, text: 'Juros são o preço do dinheiro.' }], added: [1], removed: false, conflict: null, kind: 'lesson' })
  expect(await (await POST(post({ topic: 'Juros', text: 'Juros são o preço do dinheiro.' }))).json()).toEqual({
    notebook: [{ n: 1, text: 'Juros são o preço do dinheiro.', prior: true }],
  })
})

it('rejects a text with line breaks', async () => expect((await POST(post({ topic: 'Juros', text: 'a\nb' }))).status).toBe(400))
