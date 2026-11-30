import type { Locale } from './core/locale'
import type { Fact } from './core/notebook'
import { words } from './core/vocabulary'
import type { Source } from './sources'

/** How the user taught a fact: said aloud, typed, or pasted. */
export type Origin = NonNullable<Fact['how']>

export const ORIGIN_LABEL: Record<Origin, string> = { spoken: 'falado', typed: 'digitado', pasted: 'colado' }
const ORIGIN_LABEL_EN: Record<Origin, string> = { spoken: 'spoken', typed: 'typed', pasted: 'pasted' }

/** How a fact was taught, as a word in a language. */
export const originLabel = (how: Origin, locale: Locale = 'pt') => (locale === 'pt' ? ORIGIN_LABEL : ORIGIN_LABEL_EN)[how]

export const PASTE_MIN = 80
export const PASTE_SHARE = 0.6

/** Pasted when any of the message was pasted, spoken when it came from the microphone, typed otherwise. */
export const originOf = (pasted: number, spoken: boolean): Origin => (pasted > 0 ? 'pasted' : spoken ? 'spoken' : 'typed')

/**
 * True when a long pasted part makes up most of the message, so the pupil asks for it in the user's own words
 * instead of noting it. It asks once: the same text sent again right after is noted. It reads lengths only,
 * never whether the text is right.
 */
export const asksOwnWords = (message: string, pasted: number, asked: string | null) =>
  message !== asked && pasted >= PASTE_MIN && pasted >= PASTE_SHARE * message.length

export const COPY_MIN_WORDS = 6

/**
 * True when most of the message's words, more than `PASTE_SHARE`, appear in one source the user saved: typed
 * out from the source rather than explained. It compares words only, never whether the text is right, and asks
 * once, like a paste.
 */
export function copiesSource(message: string, sources: Pick<Source, 'title' | 'snippet'>[], asked: string | null) {
  const said = words(message)
  if (message === asked || said.length < COPY_MIN_WORDS) return false
  return sources.some((s) => {
    const source = new Set(words(`${s.title} ${s.snippet}`))
    return said.filter((w) => source.has(w)).length > PASTE_SHARE * said.length
  })
}

/** Marks the facts a turn added with how the message was taught, and keeps the marks of the others. Guesses get none. */
export const marked = (before: Fact[], after: Fact[], added: number[], how: Origin): Fact[] =>
  after.map((f) => {
    const kept = added.includes(f.n) ? (f.from ? undefined : how) : before.find((b) => b.n === f.n)?.how
    return kept ? { ...f, how: kept } : f
  })
