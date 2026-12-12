import type { Locale } from './core/locale'
import type { Fact } from './core/notebook'
import { contentWords, words } from './core/vocabulary'

export type Entry = { word: string; facts: number[] }

/**
 * The words the user taught, from the taught facts only (not the guesses): each content word once, as the user spelled
 * it, with the numbers of the facts that use it, in alphabetical order. A word keeps its capital only where it has one
 * away from the start of a sentence, so "Fotossíntese é…" lists "fotossíntese" and "a Lua" lists "Lua".
 */
export function glossary(facts: Fact[], locale: Locale = 'pt'): Entry[] {
  const found = new Map<string, Entry & { proper: boolean }>()
  for (const fact of facts) {
    if (fact.from) continue
    for (const match of fact.text.matchAll(/[\p{L}\p{N}]+/gu)) {
      const token = match[0]
      const [key] = words(token)
      if (!key || !contentWords(token, locale).length) continue
      const startsSentence = /^[^\p{L}\p{N}]*$|[.!?:][^\p{L}\p{N}]*$/u.test(fact.text.slice(0, match.index))
      const proper = !startsSentence && token[0] !== token[0].toLowerCase()
      const entry = found.get(key) ?? { word: token.toLocaleLowerCase(locale), facts: [], proper: false }
      if (proper && !entry.proper) Object.assign(entry, { word: token, proper: true })
      if (!entry.facts.includes(fact.n)) entry.facts.push(fact.n)
      found.set(key, entry)
    }
  }
  return [...found.values()].map(({ word, facts }) => ({ word, facts })).sort((a, b) => a.word.localeCompare(b.word, locale, { sensitivity: 'base' }))
}
