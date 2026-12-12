import type { Locale } from './core/locale'
import { contentWords, rootOf, singular } from './core/vocabulary'

/**
 * A web page the user can read: its title, the passage most about the question, and the page's own image when it has one.
 * It is never a fact and never reaches a model: only what the user explains is learned.
 */
export type Source = { title: string; url: string; snippet: string; image?: string }

type Result = { title?: string; url?: string; description?: string; markdown?: string; metadata?: { ogImage?: string | string[] } }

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
const EXCERPT = 420

const siteOf = (url: string, locale: Locale) => {
  try {
    const { protocol, hostname } = new URL(url)
    if (protocol !== 'https:' || READERS.includes(hostname)) return undefined
    return Object.keys(SITES[locale]).find((site) => hostname === site || hostname.endsWith(`.${site}`))
  } catch {
    return undefined
  }
}

/** The names of the sites a search in this language looks at, as the interface shows them. */
export const siteNames = (locale: Locale) => Object.values(SITES[locale])

/** The name the interface shows for a source's site, in either language's list, or its host name. */
export function siteName(url: string): string {
  const { hostname } = new URL(url)
  for (const sites of Object.values(SITES)) {
    const site = Object.keys(sites).find((s) => hostname === s || hostname.endsWith(`.${s}`))
    if (site) return sites[site]
  }
  return hostname.replace(/^www\./, '')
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

/** Whether a URL is an article from the source sites for this language. */
export function isSourceArticle(url: string, locale: Locale): boolean {
  try {
    return !!siteOf(url, locale) && isArticle(url)
  } catch {
    return false
  }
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

const shortened = (text: string, max = SNIPPET) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= max ? flat : `${flat.slice(0, flat.lastIndexOf(' ', max))}…`
}

/** A paragraph of a page's markdown as plain prose: no images or Wikipedia notes, links as their text, no citation marks, emphasis or headings. */
const prose = (paragraph: string) =>
  paragraph
    .replace(/\\/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[\[[^\]]*\]\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[\d+\]/g, '')
    .replace(/[*_`#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const isProse = (text: string) => text.length >= 80 && /[.!?]/.test(text) && text.split(' ').length >= 12 && !/^[-|+]/.test(text)

/**
 * The passage of a page most about the question and the topic: up to three sentences in a row of one paragraph, the ones
 * that share the most of their words, followed by the next ones while they fit, at most 420 characters. Undefined when no sentence of the page shares one.
 */
export function excerptOf(markdown: string, question: string, topic: string | undefined, locale: Locale): string | undefined {
  const wanted = new Set([...keys(question, locale), ...keys(topic ?? '', locale)])
  let best: { text: string; score: number; start: string } | undefined
  for (const paragraph of markdown
    .split(/\n\s*\n/)
    .map(prose)
    .filter(isProse)) {
    const sentences = paragraph.split(/(?<=[.!?])\s+(?=\p{Lu})/u)
    for (let i = 0; i < sentences.length; i++) {
      let text = ''
      const seen = new Set<string>()
      for (let j = i; j < Math.min(i + 3, sentences.length); j++) {
        if (text && text.length + sentences[j].length > EXCERPT) break
        text = text ? `${text} ${sentences[j]}` : sentences[j]
        for (const k of keys(sentences[j], locale)) if (wanted.has(k)) seen.add(k)
        if (seen.size && (!best || seen.size > best.score || (seen.size === best.score && best.start === sentences[i])))
          best = { text, score: seen.size, start: sentences[i] }
      }
    }
  }
  return best && shortened(best.text, EXCERPT)
}

/** A text cut into pieces, with the words that match the question or the topic marked, for the interface to highlight. */
export function marked(text: string, question: string, topic: string | undefined, locale: Locale): { text: string; match: boolean }[] {
  const wanted = new Set([...keys(question, locale), ...keys(topic ?? '', locale)])
  return text
    .split(/([\p{L}\p{N}]+)/u)
    .filter(Boolean)
    .map((piece) => {
      const [word] = contentWords(piece, locale)
      return { text: piece, match: !!word && wanted.has(keyOf(word, locale)) }
    })
}

const imageOf = (metadata: Result['metadata']) => {
  const image = [metadata?.ogImage].flat()[0]
  try {
    return image && new URL(image).protocol === 'https:' ? image : undefined
  } catch {
    return undefined
  }
}

/**
 * Keeps articles from the sites of the user's language that match the question or the topic, best first, at most five,
 * as plain text: the page's passage most about the question (its description when none is), and its own image.
 * An empty list means nothing relevant was found.
 */
export function toSources(results: Result[], question: string, topic: string | undefined, locale: Locale): Source[] {
  return results
    .filter((r): r is Result & { title: string; url: string } => !!r.title && !!r.url && isSourceArticle(r.url, locale))
    .map((r) => {
      const excerpt = r.markdown ? excerptOf(r.markdown, question, topic, locale) : undefined
      return { r, excerpt, score: relevance({ title: r.title, description: `${r.description ?? ''} ${excerpt ?? ''}` }, question, topic, locale) }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ r, excerpt }) => {
      const image = imageOf(r.metadata)
      return { title: shortened(r.title), url: r.url, snippet: excerpt ?? shortened(r.description ?? ''), ...(image && { image }) }
    })
}

/** Searches the sites of the user's language with Firecrawl, for the question and the pupil's topic, reading each page found. */
export async function searchSources(question: string, topic: string | undefined, locale: Locale, key: string): Promise<Source[]> {
  const response = await fetch('https://api.firecrawl.dev/v2/search', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      query: queryFor(question, topic, locale),
      limit: 6,
      sources: [{ type: 'web' }],
      includeDomains: Object.keys(SITES[locale]),
      country: COUNTRY[locale],
      scrapeOptions: { formats: ['markdown'], onlyMainContent: true },
    }),
    signal: AbortSignal.timeout(25_000),
  })
  if (!response.ok) throw new Error(`firecrawl ${response.status}`)
  const { data } = (await response.json()) as { data?: { web?: Result[] } }
  return toSources(data?.web ?? [], question, topic, locale)
}
