import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { notebook, route, streamed, topic } from './input'

const post = (body: unknown, ip = '10.0.0.1') =>
  new Request('http://test/api/x', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(body) })

describe('notebook schema', () => {
  it('accepts facts and guesses', () =>
    expect(
      notebook.safeParse([
        { n: 1, text: 'A' },
        { n: 2, text: 'B', from: [1] },
      ]).success,
    ).toBe(true))
  it('rejects a line break, which could start a fake prompt section', () => expect(notebook.safeParse([{ n: 1, text: 'A\nCritério: x' }]).success).toBe(false))
  it('rejects more than 40 entries', () => expect(notebook.safeParse(Array.from({ length: 41 }, (_, i) => ({ n: i + 1, text: 'A' }))).success).toBe(false))
  it('rejects a guess with more than three sources', () => expect(notebook.safeParse([{ n: 5, text: 'g', from: [1, 2, 3, 4] }]).success).toBe(false))
})

describe('topic schema', () => {
  it('accepts a school subject', () => expect(topic.safeParse('Fases da Lua').success).toBe(true))
  it('rejects an obscene topic', () => expect(topic.safeParse('Pornografia').success).toBe(false))
})

describe('route', () => {
  const echo = route(z.object({ a: z.number() }), async ({ a }) => ({ a }))

  it('answers valid input', async () => expect(await (await echo(post({ a: 1 }, '10.0.0.2'))).json()).toEqual({ a: 1 }))
  it('rejects invalid input', async () => expect((await echo(post({ a: 'x' }, '10.0.0.3'))).status).toBe(400))

  it('hides what went wrong', async () => {
    const failing = route(z.object({}), async () => {
      throw new Error('criterion: Nas folhas')
    })
    const response = await failing(post({}, '10.0.0.4'))
    expect(response.status).toBe(500)
    expect(await response.text()).not.toContain('folhas')
  })

  it('limits each client to 30 requests a minute', async () => {
    const statuses = []
    for (let i = 0; i < 31; i++) statuses.push((await echo(post({ a: 1 }, '10.0.0.5'))).status)
    expect(statuses.at(-2)).toBe(200)
    expect(statuses.at(-1)).toBe(429)
  })
})

describe('JSON body limit', () => {
  const limit = 2.5 * 1024 * 1024
  const schema = z.object({ a: z.number() })
  const streamPost = (body: ReadableStream<Uint8Array>, headers: HeadersInit) => {
    const init = { method: 'POST', body, headers, duplex: 'half' }
    return new Request('http://test/api/x', init)
  }

  it('rejects an oversized declared length without reading the body', async () => {
    const handle = vi.fn()
    const pull = vi.fn()
    const body = new ReadableStream<Uint8Array>({ pull }, { highWaterMark: 0 })
    const request = streamPost(body, { 'content-length': String(limit + 1) })
    const response = await route(schema, handle)(request)
    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({ error: 'Pedido inválido.' })
    expect(pull).not.toHaveBeenCalled()
    expect(handle).not.toHaveBeenCalled()
  })

  it.each([undefined, '10'])('stops oversized streamed input with Content-Length %s', async (length) => {
    const handle = vi.fn()
    const cancel = vi.fn()
    const chunk = new TextEncoder().encode('é'.repeat(limit / 4 + 1))
    const pull = vi.fn((controller: ReadableStreamDefaultController<Uint8Array>) => controller.enqueue(chunk))
    const body = new ReadableStream({ pull, cancel }, { highWaterMark: 0 })
    const headers = new Headers()
    if (length) headers.set('content-length', length)
    const request = streamPost(body, headers)
    const response = await streamed(schema, handle)(request)
    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({ error: 'Pedido inválido.' })
    expect(pull).toHaveBeenCalledTimes(2)
    expect(cancel).toHaveBeenCalledOnce()
    expect(handle).not.toHaveBeenCalled()
  })

  it('accepts the largest prior-exam list even when all code units are escaped', async () => {
    const read = route(z.object({ previous: z.array(z.string().max(20_000)).max(20) }), async ({ previous }) => ({ count: previous.length }))
    const entry = `"${'\\u0061'.repeat(20_000)}"`
    const body = `{"previous":[${Array.from({ length: 20 }, () => entry).join(',')}]}`
    const response = await read(new Request('http://test/api/x', { method: 'POST', body }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ count: 20 })
  })
})
