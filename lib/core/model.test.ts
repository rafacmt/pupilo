import { generateText } from 'ai'
import { expect, it, vi } from 'vitest'
import { z } from 'zod'
import { ask } from './model'

vi.mock('@ai-sdk/anthropic', () => ({ anthropic: (id: string) => id }))
vi.mock('ai', () => ({ generateText: vi.fn(), Output: { object: (options: unknown) => options } }))
const generated = vi.mocked(generateText)

it('returns the structured output of one call, with the output, retry and time limits', async () => {
  generated.mockResolvedValue({ output: { n: 1 } } as never)
  const schema = z.object({ n: z.number() })
  expect(await ask(schema, 'system text', 'prompt text')).toEqual({ n: 1 })
  expect(generated).toHaveBeenCalledTimes(1)
  const options = generated.mock.calls[0][0]
  expect(options).toMatchObject({ output: { schema }, system: 'system text', prompt: 'prompt text', maxOutputTokens: 6000, maxRetries: 1 })
  expect(options.abortSignal).toBeInstanceOf(AbortSignal)
})
