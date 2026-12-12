import { AsyncLocalStorage } from 'node:async_hooks'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { anthropic } from '@ai-sdk/anthropic'
import { generateText, Output } from 'ai'
import { z } from 'zod'

const MODEL = 'claude-haiku-5-5'
const model = anthropic(MODEL)

/** Attempted calls and reported usage. Only the CLI reports dollar cost. */
export type Spend = { calls: number; inputTokens: number; outputTokens: number; usd: number | null }

const meters = new AsyncLocalStorage<Spend>()

/** Counts `ask` invocations, not provider retries. Only the benchmark uses this. */
export const metered = <T>(spend: Spend, work: () => Promise<T>) => meters.run(spend, work)

function recordUsage(inputTokens = 0, outputTokens = 0, usd?: number) {
  const spend = meters.getStore()
  if (!spend) return
  spend.inputTokens += inputTokens
  spend.outputTokens += outputTokens
  spend.usd = spend.usd === null || usd === undefined ? null : spend.usd + usd
}

/**
 * One structured call to the model. Every model call in the app goes through here, with the same output and time limits.
 * `image` is a data URL; it goes before the prompt in the same user message. With `ANTHROPIC_API_KEY` set the call goes
 * to the API; without it, to the Claude Code CLI signed in on this machine, for local development and evals only; a production build refuses it.
 */
export async function ask<T>(schema: z.ZodType<T>, system: string, prompt: string, image?: string): Promise<T> {
  const spend = meters.getStore()
  if (spend) spend.calls++
  const [head, data] = image?.split(',') ?? []
  const picture = data ? { data, mediaType: head.slice(5, head.indexOf(';')) } : null
  if (!process.env.ANTHROPIC_API_KEY) {
    if (process.env.NODE_ENV === 'production') throw new Error('ANTHROPIC_API_KEY is not set')
    const { $schema, ...json } = z.toJSONSchema(schema)
    return schema.parse(await viaCli(json, system, prompt, picture))
  }
  const { output, usage } = await generateText({
    model,
    output: Output.object({ schema }),
    system,
    ...(picture
      ? {
          messages: [
            {
              role: 'user' as const,
              content: [
                { type: 'image' as const, image: picture.data, mediaType: picture.mediaType },
                { type: 'text' as const, text: prompt },
              ],
            },
          ],
        }
      : { prompt }),
    maxOutputTokens: 6000,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(25_000),
  })
  recordUsage(usage.inputTokens, usage.outputTokens)
  return output
}

/**
 * Runs `claude -p` with no tools, no settings, no MCP servers, no skills and no saved session, in the temporary folder so no project instructions
 * load. The message goes on stdin as stream JSON, never as a shell argument, so the user's text cannot reach a shell.
 */
function viaCli(schema: unknown, system: string, prompt: string, image: { data: string; mediaType: string } | null): Promise<unknown> {
  const content = [
    ...(image ? [{ type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.data } }] : []),
    { type: 'text', text: prompt },
  ]
  const args = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--model', MODEL, '--tools', '', '--setting-sources', '']
  args.push('--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--system-prompt', system, '--json-schema', JSON.stringify(schema))
  return new Promise((resolve, reject) => {
    const child = spawn('claude', args, { cwd: tmpdir(), signal: AbortSignal.timeout(45_000) })
    let out = ''
    child.stdout.on('data', (chunk) => {
      out += chunk
    })
    child.on('error', reject)
    child.on('close', (code) => {
      try {
        const result = JSON.parse(out.trim().split('\n').at(-1) ?? '')
        if (code !== 0 || result.type !== 'result' || result.is_error) throw new Error('cli')
        const { input_tokens = 0, cache_creation_input_tokens = 0, cache_read_input_tokens = 0, output_tokens = 0 } = result.usage ?? {}
        recordUsage(input_tokens + cache_creation_input_tokens + cache_read_input_tokens, output_tokens, result.total_cost_usd)
        resolve(result.structured_output)
      } catch (error) {
        reject(error)
      }
    })
    child.stdin.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content } })}\n`)
  })
}
