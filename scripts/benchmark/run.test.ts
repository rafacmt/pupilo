import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { generateText, writeFileSync } = vi.hoisted(() => ({ generateText: vi.fn(), writeFileSync: vi.fn() }))

vi.mock('node:fs', async (importOriginal) => ({ ...(await importOriginal<typeof import('node:fs')>()), writeFileSync }))
vi.mock('ai', async (importOriginal) => ({ ...(await importOriginal<typeof import('ai')>()), generateText }))
vi.mock('../../lib/core/model', (importOriginal) => importOriginal())
vi.mock('../../lib/core/turn', async () => {
  const { z } = await import('zod')
  const { ask } = await import('../../lib/core/model')
  return {
    teach: async () => {
      await ask(z.object({}), 'system', 'prompt')
      return { move: null, lines: [], notebook: [] }
    },
  }
})
vi.mock('../../lib/core/exam', () => ({ answerOne: async () => ({ answer: '', right: false }) }))

const argv = process.argv

function run(...args: string[]) {
  process.argv = [argv[0], 'scripts/benchmark.ts', ...args]
  return import('../benchmark')
}

describe('benchmark', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.resetAllMocks()
    vi.stubEnv('ANTHROPIC_API_KEY', 'test')
    vi.spyOn(console, 'table').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    process.argv = argv
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each([['--max-calls'], ['--max-calls', '-1'], ['--max-calls', '1.5'], ['--max-calls', 'NaN'], ['--max-calls', '9007199254740992']])(
    'rejects invalid arguments: %j %s',
    async (...args) => {
      await expect(run(...args)).rejects.toThrow('N must be a non-negative safe integer')
      expect(generateText).not.toHaveBeenCalled()
      expect(writeFileSync).not.toHaveBeenCalled()
    },
  )

  it('reports every session skipped and no metrics when the budget is zero', async () => {
    await run('--max-calls', '0')
    expect(generateText).not.toHaveBeenCalled()
    expect(JSON.parse(writeFileSync.mock.calls[0][1])).toMatchObject({
      calls: 0,
      skipped: 15,
      failed: [],
      sessions: [],
      summary: {
        perSession: { sessions: 0, calls: null, inputTokens: null, outputTokens: null, usd: null },
        usdRange: null,
        grader: { n: 0, accuracy: null, kappa: null },
      },
    })
  })

  it('counts failed and in-flight attempts before starting another session and reports API tokens, not dollars', async () => {
    const usage = { inputTokens: 3, outputTokens: 2 }
    const pending = Promise.withResolvers<{ output: object; usage: typeof usage }>()
    generateText.mockRejectedValueOnce(new Error('timeout')).mockReturnValueOnce(pending.promise).mockResolvedValue({ output: {}, usage })
    const result = run('--max-calls', '2')
    await vi.waitFor(() => expect(generateText).toHaveBeenCalledTimes(2))
    pending.resolve({ output: {}, usage })
    await result

    const report = JSON.parse(writeFileSync.mock.calls[0][1])
    expect(report).toMatchObject({ skipped: 13, failed: [{ persona: 'complete' }], sessions: [{ persona: 'partial' }] })
    expect(report.calls).toBe(generateText.mock.calls.length)
    expect(report.calls).toBeGreaterThan(2)
    expect(report.summary.usdRange).toBeNull()
    expect(report.summary.perSession).toEqual({
      sessions: 1,
      calls: report.calls - 1,
      inputTokens: (report.calls - 1) * usage.inputTokens,
      outputTokens: (report.calls - 1) * usage.outputTokens,
      usd: null,
    })
  })
})
