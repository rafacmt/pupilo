import { writeFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import data from '../data/bncc/ciencias.json'

vi.mock('node:fs', () => ({ writeFileSync: vi.fn() }))
vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn().mockResolvedValue(undefined) }))

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it.each([402, 429])('stops without writing when Firecrawl returns HTTP %s while polling', async (status) => {
  const fetch = vi.fn((_url: string, init: RequestInit) =>
    Promise.resolve(init.method === 'POST' ? Response.json({ id: 'test-job' }) : Response.json({}, { status })),
  )
  vi.stubGlobal('fetch', fetch)
  await expect(import('./bncc')).rejects.toThrow(`firecrawl poll: HTTP ${status}`)
  expect(fetch).toHaveBeenCalledTimes(4)
  expect(fetch.mock.calls.every(([, init]) => init.signal?.aborted)).toBe(true)
  expect(writeFileSync).not.toHaveBeenCalled()
})

it('aborts pending requests without writing when the extraction deadline expires', async () => {
  const deadline = new AbortController()
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline.signal)
  const fetch = vi.fn((_url: string, { signal }: RequestInit) => {
    deadline.abort()
    return Promise.reject(signal?.reason)
  })
  vi.stubGlobal('fetch', fetch)
  await expect(import('./bncc')).rejects.toThrow('firecrawl extraction timed out')
  expect(fetch.mock.calls.every(([, init]) => init.signal?.aborted)).toBe(true)
  expect(writeFileSync).not.toHaveBeenCalled()
})

it('does not overwrite the dataset when a completed extraction omits an expected code', async () => {
  const jobs = ['ef', 'em']
  const fetch = vi.fn((url: string, init: RequestInit) => {
    if (init.method === 'POST') return Promise.resolve(Response.json({ id: jobs.shift() }))
    const skills = url.endsWith('/ef') ? data.skills.filter((s) => s.stage === 'EF') : data.skills.filter((s) => s.stage === 'EM' && s.code !== 'EM13CNT209')
    return Promise.resolve(Response.json({ status: 'completed', data: { skills } }))
  })
  vi.stubGlobal('fetch', fetch)
  await expect(import('./bncc')).rejects.toThrow('firecrawl returned an incomplete or invalid EM code set')
  expect(writeFileSync).not.toHaveBeenCalled()
})
