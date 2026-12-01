import { afterEach, expect, it, vi } from 'vitest'
import { stream } from './api'

vi.mock('./storage', () => ({ currentLocale: () => 'pt' }))

afterEach(() => vi.unstubAllGlobals())

it('aborts an exam stream while it waits for a question', async () => {
  const attempt = new AbortController()
  vi.stubGlobal('fetch', async (_url: string, { signal }: RequestInit) => {
    const body = new ReadableStream({
      start(controller) {
        signal?.addEventListener('abort', () => controller.error(signal.reason), { once: true })
      },
    })
    return new Response(body)
  })
  const pending = stream('exam', {}, vi.fn(), attempt.signal)
  attempt.abort()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
})
