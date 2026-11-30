import type { Locale } from './core/locale'
import type { Fact } from './core/notebook'
import { contentWords, rootOf } from './core/vocabulary'
import { documentLocale } from './preferences'

/** A line of the map: two facts that share a taught term, or a guess and a fact it came from. */
export type MapEdge = { from: number; to: number; kind: 'term' | 'guess'; terms: string[] }
export type KnowledgeMap = { facts: Fact[]; edges: MapEdge[]; open: string[] }

const COMMON_FROM = 6

/** The content words of a fact, one per key, in lowercase as the user wrote them. */
function terms(fact: Fact, locale: Locale) {
  const byKey = new Map<string, string>()
  for (const written of fact.text.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    const w = contentWords(written, locale)[0]
    if (!w) continue
    const key = rootOf(w, locale) ?? w
    if (!byKey.has(key)) byKey.set(key, written)
  }
  return byKey
}

/**
 * The notebook as a map. Taught facts are joined when they share a
 * taught term, matched by a spelling prefix. From six taught facts up, a term in more than half
 * of them (usually the topic's own word) joins nothing. A guess is joined to the facts it came from.
 * `open` are the questions of the last exam still unanswered, shown by their text only.
 */
export function knowledgeMap(notebook: Fact[], open: string[], locale: Locale = documentLocale()): KnowledgeMap {
  const taught = notebook.filter((f) => !f.from).map((f) => ({ n: f.n, terms: terms(f, locale) }))
  const common = new Set(
    taught.length >= COMMON_FROM
      ? [...new Set(taught.flatMap((f) => [...f.terms.keys()]))].filter((key) => taught.filter((f) => f.terms.has(key)).length > taught.length / 2)
      : [],
  )
  const edges: MapEdge[] = []
  for (const [i, a] of taught.entries())
    for (const b of taught.slice(i + 1)) {
      const shared = [...a.terms].filter(([key]) => b.terms.has(key) && !common.has(key)).map(([, w]) => w)
      if (shared.length) edges.push({ from: a.n, to: b.n, kind: 'term', terms: shared })
    }
  for (const guess of notebook.filter((f) => f.from))
    for (const n of guess.from ?? []) if (notebook.some((f) => f.n === n)) edges.push({ from: guess.n, to: n, kind: 'guess', terms: [] })
  return { facts: notebook, edges, open }
}

/** Taught facts no line reaches. */
export const alone = (map: KnowledgeMap) => map.facts.filter((f) => !f.from && !map.edges.some((e) => e.from === f.n || e.to === f.n))
