import type { Step } from './core/steps'
import { currentLocale } from './storage'

/** Posts JSON to one of the app's routes, with the language in use. Throws on any failure; the routes never explain why. */
export async function post<T>(
  route: 'turn' | 'answer-key' | 'exam' | 'search' | 'notes' | 'material' | 'assignment',
  body: object,
  signal?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(70_000)
  const response = await fetch(`/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...body, locale: currentLocale() }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (!response.ok) throw new Error(route)
  return response.json()
}

/** Posts to a streamed route, hands each finished step to `onStep`, and resolves with the final result. */
export async function stream<T>(route: 'turn' | 'exam', body: object, onStep: (step: Step) => void, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(70_000)
  const response = await fetch(`/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...body, locale: currentLocale() }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (!response.ok || !response.body) throw new Error(route)
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) throw new Error(route)
    buffer += value
    for (let end = buffer.indexOf('\n'); end >= 0; end = buffer.indexOf('\n')) {
      const line = JSON.parse(buffer.slice(0, end))
      buffer = buffer.slice(end + 1)
      if (line.step) onStep(line.step)
      else if ('done' in line) return line.done
      else throw new Error(route)
    }
  }
}
