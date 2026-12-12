import type { Locale } from '@pupilo/lib/core/locale'
import type { Step } from '@pupilo/lib/core/steps'
import { fetch } from 'expo/fetch'

type Route = 'turn' | 'answer-key' | 'exam' | 'search' | 'notes'

/** Where the web app's routes live. The app keeps nothing on a server of its own. */
const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '')
const TIMEOUT_MS = 70_000

/** A signal that aborts after the timeout or with `signal`, whichever comes first. */
function deadline(signal?: AbortSignal) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('timeout')), TIMEOUT_MS)
  const follow = () => controller.abort(signal?.reason)
  if (signal?.aborted) follow()
  else signal?.addEventListener('abort', follow, { once: true })
  const done = () => {
    clearTimeout(timer)
    signal?.removeEventListener('abort', follow)
  }
  return { signal: controller.signal, done }
}

async function request(route: Route, body: object, locale: Locale, signal?: AbortSignal) {
  if (!API_URL) throw new Error('EXPO_PUBLIC_API_URL is not set')
  return fetch(`${API_URL}/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...body, locale }),
    signal,
  })
}

/** Posts JSON to one of the routes, with the language in use. Throws on any failure; the routes never explain why. */
export async function post<T>(route: Route, body: object, locale: Locale, signal?: AbortSignal): Promise<T> {
  const time = deadline(signal)
  try {
    const response = await request(route, body, locale, time.signal)
    if (!response.ok) throw new Error(route)
    return (await response.json()) as T
  } finally {
    time.done()
  }
}

/**
 * Splits newline-delimited JSON as it arrives: `push` takes each decoded chunk and calls `line` for every whole line.
 * The routes stream `{ step }` lines, then `{ done }` or `{ error }`.
 */
export function lineReader(line: (value: unknown) => void) {
  let buffer = ''
  return (chunk: string) => {
    buffer += chunk
    for (let end = buffer.indexOf('\n'); end >= 0; end = buffer.indexOf('\n')) {
      const text = buffer.slice(0, end).trim()
      buffer = buffer.slice(end + 1)
      if (text) line(JSON.parse(text))
    }
  }
}

/** Posts to a streamed route, hands each finished step to `onStep`, and resolves with the final result. */
export async function stream<T>(route: 'turn' | 'exam', body: object, locale: Locale, onStep: (step: Step) => void, signal?: AbortSignal): Promise<T> {
  const time = deadline(signal)
  try {
    const response = await request(route, body, locale, time.signal)
    if (!response.ok || !response.body) throw new Error(route)
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let result: { value: T } | null = null
    const push = lineReader((line) => {
      const l = line as { step?: Step; done?: T }
      if (l.step) onStep(l.step)
      else if (l && typeof l === 'object' && 'done' in l) result = { value: l.done as T }
      else throw new Error(route)
    })
    for (;;) {
      const { value, done } = await reader.read()
      if (value) push(decoder.decode(value, { stream: !done }))
      if (result) return (result as { value: T }).value
      if (done) throw new Error(route)
    }
  } finally {
    time.done()
  }
}
