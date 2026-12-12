import type { Locale } from './core/locale'
import { FACT_TEXT_LIMIT, NOTEBOOK_LIMIT } from './core/notebook'
import { contentWords, rootOf } from './core/vocabulary'
import { isSourceArticle, type Source } from './sources'

/** A question of a class's latest round, with how many students' pupils answered it and how many were not accepted. */
export type Gap = { assignment_id: string; question_no: number; question: string | null; missed: number; answered: number }

/** One student's pupil for one assignment: its notebook as stored, and its answers to the latest round. */
export type ClassPupil = {
  assignment_id: string
  facts: unknown[]
  attempts: { round: number; question_no: number; accepted: boolean }[]
}

/** A fact as taught, the same words in any case or accents counted once, and how many pupils of students who missed the question hold it. */
export type GapFact = { text: string; pupils: number }

/** What the teacher sees for one missed question: the facts behind the missed answers, and sources to read in class. No student is named. */
export type GapSources = Gap & { question: string; facts: GapFact[]; sources: Source[] }

/** The most missed questions looked up for a class: three, so a class costs at most three searches a day. */
const GAPS_LOOKED_UP = 3
const FACTS_SHOWN = 3
/** Pages shown for each question. */
export const SOURCES_SHOWN = 2

const keyOf = (w: string, locale: Locale) => rootOf(w, locale) ?? w
const keys = (text: string, locale: Locale) => new Set(contentWords(text, locale).map((w) => keyOf(w, locale)))
const normal = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()

/** The questions worth a search: missed by at least one pupil and with their text known, most missed first, at most three. */
export function gapsToLookUp(gaps: Gap[]): (Gap & { question: string })[] {
  return gaps
    .filter((g): g is Gap & { question: string } => g.missed > 0 && !!g.question?.trim())
    .sort((a, b) => b.missed / b.answered - a.missed / a.answered || a.question_no - b.question_no)
    .slice(0, GAPS_LOOKED_UP)
}

/**
 * The taught facts behind a missed question: in the notebooks of the pupils whose latest answer to it was not accepted,
 * the facts that share a word with the question beyond the topic's own words. The ones held by most of those pupils come
 * first, then the ones that share more words. This reads the exam's result, not whether a fact is true.
 */
export function factsBehind(gap: Gap & { question: string }, pupils: ClassPupil[], topic: string, locale: Locale = 'pt'): GapFact[] {
  const topicKeys = keys(topic, locale)
  const asked = [...keys(gap.question, locale)].filter((k) => !topicKeys.has(k))
  const found = new Map<string, { text: string; pupils: number; shared: number }>()
  for (const pupil of pupils) {
    if (pupil.assignment_id !== gap.assignment_id) continue
    const latest = Math.max(0, ...pupil.attempts.map((a) => a.round))
    if (!pupil.attempts.some((a) => a.round === latest && a.question_no === gap.question_no && !a.accepted)) continue
    const seen = new Set<string>()
    for (const fact of pupil.facts.slice(0, NOTEBOOK_LIMIT)) {
      if (!fact || typeof fact !== 'object' || !('text' in fact) || typeof fact.text !== 'string') continue
      if (fact.text.length > FACT_TEXT_LIMIT || !fact.text.trim()) continue
      const factKeys = keys(fact.text, locale)
      const shared = asked.filter((k) => factKeys.has(k)).length
      const id = normal(fact.text)
      if (!shared || seen.has(id)) continue
      seen.add(id)
      const entry = found.get(id) ?? { text: fact.text.trim(), pupils: 0, shared }
      entry.pupils++
      found.set(id, entry)
    }
  }
  return [...found.values()]
    .sort((a, b) => b.pupils - a.pupils || b.shared - a.shared)
    .slice(0, FACTS_SHOWN)
    .map(({ text, pupils }) => ({ text, pupils }))
}

const DAY_MS = 24 * 60 * 60 * 1000

/** A stored search for a class's question, kept as an insight of kind 'gap'. */
export type CachedSearch = {
  assignment_id: string | null
  created_at: string
  payload: { question_no?: unknown; question?: unknown; topic?: unknown; locale?: unknown; sources?: unknown }
}

function isCachedSource(source: unknown, locale: Locale): source is Source {
  if (!source || typeof source !== 'object' || !('url' in source) || typeof source.url !== 'string') return false
  return (
    'title' in source &&
    typeof source.title === 'string' &&
    !!source.title &&
    'snippet' in source &&
    typeof source.snippet === 'string' &&
    (!('image' in source) || typeof source.image === 'string') &&
    isSourceArticle(source.url, locale)
  )
}

/** The sources found for this question in the last day, newest first, or undefined when it has to be searched again. */
export function cachedSources(cache: CachedSearch[], gap: Gap & { question: string }, topic: string, locale: Locale, now = Date.now()): Source[] | undefined {
  const hit = cache
    .filter(
      (c) =>
        c.assignment_id === gap.assignment_id &&
        c.payload.question_no === gap.question_no &&
        c.payload.question === gap.question &&
        c.payload.topic === topic &&
        c.payload.locale === locale &&
        Array.isArray(c.payload.sources) &&
        now - Date.parse(c.created_at) < DAY_MS,
    )
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0]
  const sources = hit?.payload.sources
  if (Array.isArray(sources)) return sources.filter((source) => isCachedSource(source, locale)).slice(0, SOURCES_SHOWN)
}
