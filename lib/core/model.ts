import { anthropic } from '@ai-sdk/anthropic'
import { generateText, Output } from 'ai'
import type { z } from 'zod'

const model = anthropic('claude-haiku-5-5')

/** One structured call to the model. Every model call in the app goes through here, with the same output and time limits. */
export async function ask<T>(schema: z.ZodType<T>, system: string, prompt: string): Promise<T> {
  const { output } = await generateText({
    model,
    output: Output.object({ schema }),
    system,
    prompt,
    maxOutputTokens: 6000,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(25_000),
  })
  return output
}
