import { afterEach, expect, it, vi } from 'vitest'
import { post, stream } from './api'
import type { Step } from './core/steps'

afterEach(() => vi.unstubAllGlobals())

const answer = (response: Response) => {
  const fetched = vi.fn(async (_url: string, _init: RequestInit) => response)
  vi.stubGlobal('fetch', fetched)
  return fetched
}

const chunks = (...parts: string[]) =>
  new Response(
    new ReadableStream({
      start(controller) {
        for (const part of parts) controller.enqueue(new TextEncoder().encode(part))
        controller.close()
      },
    }),
  )

const steps = async (response: Response) => {
  answer(response)
  const seen: Step[] = []
  const done = await stream('turn', {}, (step) => seen.push(step))
  return { seen, done }
}

it('posts JSON to the route and returns what it answered', async () => {
  const fetched = answer(Response.json({ sealed: 'abc' }))
  expect(await post('answer-key', { topic: 'Lua' })).toEqual({ sealed: 'abc' })
  const [url, init] = fetched.mock.calls[0]
  expect(url).toBe('/api/answer-key')
  expect(init.method).toBe('POST')
  expect(init.body).toBe('{"topic":"Lua"}')
})

it('throws the route name alone when the route fails', async () => {
  answer(Response.json({ error: 'secret detail' }, { status: 500 }))
  await expect(post('turn', {})).rejects.toThrow(/^turn$/)
})

it('hands over each step in order and resolves with the result', async () => {
  const { seen, done } = await steps(chunks('{"step":{"kind":"checked"}}\n{"step":{"kind":"calculated"}}\n{"done":{"ok":true}}\n'))
  expect(seen).toEqual([{ kind: 'checked' }, { kind: 'calculated' }])
  expect(done).toEqual({ ok: true })
})

it('joins a line that arrives in two chunks', async () => {
  const { seen, done } = await steps(chunks('{"step":{"kind":"che', 'cked"}}\n{"done"', ':null}\n'))
  expect(seen).toEqual([{ kind: 'checked' }])
  expect(done).toBeNull()
})

it('throws when the stream ends before the result', async () => {
  answer(chunks('{"step":{"kind":"checked"}}\n'))
  await expect(stream('exam', {}, () => {})).rejects.toThrow(/^exam$/)
})

it('throws on a line that is neither a step nor the result', async () => {
  answer(chunks('{"error":true}\n'))
  await expect(stream('turn', {}, () => {})).rejects.toThrow(/^turn$/)
})

it('throws when a streamed route fails', async () => {
  answer(new Response('{"done":1}\n', { status: 429 }))
  await expect(stream('turn', {}, () => {})).rejects.toThrow(/^turn$/)
})
