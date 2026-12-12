import { expect, it, vi } from 'vitest'
import { look } from '../../../lib/core/look'
import { report } from '../../../lib/core/steps'
import { teach } from '../../../lib/core/turn'
import { POST } from './route'

vi.mock('../../../lib/core/turn', () => ({ teach: vi.fn() }))
vi.mock('../../../lib/core/look', () => ({ look: vi.fn() }))
const taught = vi.mocked(teach)
const looked = vi.mocked(look)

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
  move: 'repeat' as const,
  verdict: null,
  lines: [{ text: 'Ah, entendi!', fact: null }],
}

it('streams each finished step, then the turn with the character events', async () => {
  taught.mockImplementation(async () => {
    report({ kind: 'noted', added: [1], removed: false, notebook: [fact] })
    report({ kind: 'wrote', asking: false })
    return turn
  })
  expect(await lines(await POST(post(body)))).toEqual([
    { step: { kind: 'noted', added: [1], removed: false, notebook: [fact] } },
    { step: { kind: 'wrote', asking: false } },
    { done: { notebook: [fact], added: [1], move: 'repeat', lines: turn.lines, events: ['fact.added'], look: null } },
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

it('accepts a 500-character message and rejects a 501-character message before teaching', async () => {
  taught.mockResolvedValue(turn)
  const message = 'a'.repeat(500)
  const response = await POST(post({ ...body, message }))
  expect(response.status).toBe(200)
  await response.text()
  expect(taught.mock.calls[0][2]).toBe(message)
  expect((await POST(post({ ...body, message: `${message}a` }))).status).toBe(400)
  expect(taught).toHaveBeenCalledTimes(1)
})

it('passes whether an exam doubt is open to the turn, off unless the room says so', async () => {
  taught.mockResolvedValue(turn)
  await lines(await POST(post(body)))
  expect(taught.mock.calls[0].at(-2)).toBe(false)
  await lines(await POST(post({ ...body, doubt: true })))
  expect(taught.mock.calls[1].at(-2)).toBe(true)
})

it('passes the language to the turn, Portuguese when the client sends none', async () => {
  taught.mockResolvedValue(turn)
  await lines(await POST(post(body)))
  expect(taught.mock.calls[0].at(-1)).toBe('pt')
  await lines(await POST(post({ ...body, locale: 'en' })))
  expect(taught.mock.calls[1].at(-1)).toBe('en')
})

it('looks at an attached drawing and returns only the part to ask about', async () => {
  taught.mockResolvedValue(turn)
  looked.mockResolvedValue({ x: 0.1, y: 0.2, w: 0.3, h: 0.3 })
  const drawing = 'data:image/webp;base64,UklGRg=='
  const [result] = (await lines(await POST(post({ ...body, drawing })))).map((l) => l.done)
  expect(looked).toHaveBeenCalledWith(drawing, body.message)
  expect(result.look).toEqual({ x: 0.1, y: 0.2, w: 0.3, h: 0.3 })
})

it('keeps the turn when the look fails and refuses a drawing that is not an inline image', async () => {
  taught.mockResolvedValue(turn)
  looked.mockRejectedValue(new Error('vision'))
  const [result] = (await lines(await POST(post({ ...body, drawing: 'data:image/png;base64,iVBORw==' })))).map((l) => l.done)
  expect(result.lines).toEqual(turn.lines)
  expect(result.look).toBeNull()
  expect((await POST(post({ ...body, drawing: 'https://example.com/a.png' }))).status).toBe(400)
})

it('resolves a linked crop to its fixed question without passing image labels to the teaching step', async () => {
  taught.mockResolvedValue(turn)
  const drawingReply = { source: 1, box: { x: 0.5, y: 0.2, w: 0.3, h: 0.4 } }
  await lines(await POST(post({ ...body, last: 'Other dialogue', locale: 'en', message: 'That is the box.', drawingReply })))
  expect(taught.mock.calls.at(-1)?.slice(2, 4)).toEqual(['That is the box.', 'What is this here?'])
  expect(looked).not.toHaveBeenCalled()
  expect((await POST(post({ ...body, drawingReply: { ...drawingReply, box: { x: 0.8, y: 0.6, w: 0.5, h: 0.2 } } }))).status).toBe(400)
})
