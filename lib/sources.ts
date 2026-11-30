import type { Locale } from './core/locale'
import { contentWords, rootOf, singular } from './core/vocabulary'

/** A web page the user can read. It is never a fact and never reaches a model: only what the user explains is learned. */
export type Source = { title: string; url: string; snippet: string }

type Result = { title?: string; url?: string; description?: string }

/** The only sites a search may return, in the user's language, with the name the interface shows: reference and school sites. */
const SITES: Record<Locale, Record<string, string>> = {
  pt: {
    'pt.wikipedia.org': 'Wikipédia',
    'brasilescola.uol.com.br': 'Brasil Escola',
    'mundoeducacao.uol.com.br': 'Mundo Educação',
    'todamateria.com.br': 'Toda Matéria',
    'pt.khanacademy.org': 'Khan Academy',
  },
  en: {
    'en.wikipedia.org': 'Wikipedia',
    'simple.wikipedia.org': 'Simple English Wikipedia',
    'britannica.com': 'Britannica',
    'khanacademy.org': 'Khan Academy',
    'education.nationalgeographic.org': 'National Geographic Education',
  },
}

/** Hosts under an allowed site that publish what readers write, not the site's own articles. */
const READERS = ['meuartigo.brasilescola.uol.com.br']

const COUNTRY: Record<Locale, string> = { pt: 'BR', en: 'US' }

/** Words that name a Wikipedia namespace in Portuguese or English: a page under one is a file, a user, a talk or a list of pages, not an article. */
const NAMESPACES = new Set(
  'ficheiro file arquivo usuario usuaria utilizador user discussao talk especial special categoria category predefinicao template ajuda help wikipedia portal draft modulo module mediawiki'.split(
    ' ',
  ),
)

const SNIPPET = 200

const siteOf = (url: string, locale: Locale) => {
  try {
    const { protocol, hostname } = new URL(url)
    if (protocol !== 'https:' || READERS.includes(hostname)) return undefined
    return Object.keys(SITES[locale]).find((site) => hostname === site || hostname.endsWith(`.${site}`))
  } catch {
    return undefined
  }
}

/** Whether a page is an article: on Wikipedia, not a page under a namespace such as "Ficheiro:", "Usuário Discussão:" or "Category:". */
export function isArticle(url: string): boolean {
  const { hostname, pathname } = new URL(url)
  if (!hostname.endsWith('wikipedia.org')) return true
  const page = decodeURIComponent(pathname).replace(/^\/wiki\//, '')
  const colon = page.indexOf(':')
  if (colon < 0) return true
  return !page
    .slice(0, colon)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[_\s]+/)
    .some((w) => NAMESPACES.has(w))
}

/** What is sent to the search: the question, with the pupil's topic added when the question does not already name it. */
export function queryFor(question: string, topic: string | undefined, locale: Locale): string {
  const q = question.trim()
  if (!topic?.trim()) return q
  const asked = new Set(contentWords(q, locale).map((w) => keyOf(w, locale)))
  const named = contentWords(topic, locale).every((w) => asked.has(keyOf(w, locale)))
  return named ? q : `${q} ${topic.trim()}`
}

const keyOf = (w: string, locale: Locale) => rootOf(w, locale) ?? (locale === 'en' ? singular(w) : w)

const keys = (text: string, locale: Locale) => new Set(contentWords(text, locale).map((w) => keyOf(w, locale)))

/**
 * How well a result matches: each word of the question or the topic found in its title counts two, in its snippet one.
 * Zero when it shares no word of the topic and fewer than two of the question (one, for a question of one word), so it is not shown.
 */
export function relevance(result: { title: string; description?: string }, question: string, topic: string | undefined, locale: Locale): number {
  const title = keys(result.title, locale)
  const text = keys(`${result.title} ${result.description ?? ''}`, locale)
  const topicKeys = keys(topic ?? '', locale)
  const questionKeys = keys(question, locale)
  const found = [...new Set([...questionKeys, ...topicKeys])].filter((k) => text.has(k))
  const onTopic = [...topicKeys].some((k) => text.has(k))
  if (!onTopic && [...questionKeys].filter((k) => text.has(k)).length < Math.min(2, questionKeys.size)) return 0
  if (!found.length) return 0
  return found.reduce((score, k) => score + (title.has(k) ? 2 : 1), 0)
}

const shortened = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= SNIPPET ? flat : `${flat.slice(0, flat.lastIndexOf(' ', SNIPPET))}…`
}

/**
 * Keeps articles from the sites of the user's language that match the question or the topic, best first, at most five,
 * as plain text with a short snippet. An empty list means nothing relevant was found.
 */
export function toSources(results: Result[], question: string, topic: string | undefined, locale: Locale): Source[] {
  return results
    .filter((r): r is Result & { title: string; url: string } => !!r.title && !!r.url && !!siteOf(r.url, locale) && isArticle(r.url))
    .map((r) => ({ r, score: relevance(r, question, topic, locale) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ r }) => ({ title: shortened(r.title), url: r.url, snippet: shortened(r.description ?? '') }))
}

/** Searches the sites of the user's language with Firecrawl, for the question and the pupil's topic. */
export async function searchSources(question: string, topic: string | undefined, locale: Locale, key: string): Promise<Source[]> {
  const response = await fetch('https://api.firecrawl.dev/v2/search', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      query: queryFor(question, topic, locale),
      limit: 10,
      sources: [{ type: 'web' }],
      includeDomains: Object.keys(SITES[locale]),
      country: COUNTRY[locale],
    }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`firecrawl ${response.status}`)
  const { data } = (await response.json()) as { data?: { web?: Result[] } }
  return toSources(data?.web ?? [], question, topic, locale)
}
