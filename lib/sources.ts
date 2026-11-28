/** A web page the user can read. It is never a fact and never reaches a model: only what the user explains is learned. */
export type Source = { title: string; url: string; snippet: string }

/** The only sites a search may return: reference and school sites in Portuguese. */
export const ALLOWED_SITES = ['pt.wikipedia.org', 'brasilescola.uol.com.br', 'mundoeducacao.uol.com.br', 'todamateria.com.br', 'pt.khanacademy.org']

const SNIPPET = 200

const allowed = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === 'https:' && ALLOWED_SITES.some((site) => hostname === site || hostname.endsWith(`.${site}`))
  } catch {
    return false
  }
}

const shortened = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= SNIPPET ? flat : `${flat.slice(0, flat.lastIndexOf(' ', SNIPPET))}…`
}

/** Keeps results from allowed sites only, as plain text with a short snippet, at most five. */
export function toSources(results: { title?: string; url?: string; description?: string }[]): Source[] {
  return results
    .filter((r): r is { title: string; url: string; description?: string } => !!r.title && !!r.url && allowed(r.url))
    .slice(0, 5)
    .map((r) => ({ title: shortened(r.title), url: r.url, snippet: shortened(r.description ?? '') }))
}

/** Searches the allowed sites with Firecrawl. */
export async function searchSources(query: string, key: string): Promise<Source[]> {
  const response = await fetch('https://api.firecrawl.dev/v2/search', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, limit: 8, sources: [{ type: 'web' }], includeDomains: ALLOWED_SITES, country: 'BR' }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`firecrawl ${response.status}`)
  const { data } = (await response.json()) as { data?: { web?: { title?: string; url?: string; description?: string }[] } }
  return toSources(data?.web ?? [])
}
