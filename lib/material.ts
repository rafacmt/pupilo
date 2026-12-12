import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'

/**
 * A teacher's material read from a link: a web page or a PDF, as plain markdown. It only feeds the exam generator,
 * never the pupil: what the pupil knows still comes only from what the student teaches.
 */
export type Material = { url: string; title: string; markdown: string; words: number; pdf: boolean }

/** Why a link could not be read. Each one has its own message in the interface; none carries a detail from Firecrawl. */
export type Problem = 'url' | 'unreachable' | 'short' | 'large' | 'refused' | 'slow' | 'busy'

export class MaterialError extends Error {
  constructor(readonly problem: Problem) {
    super(problem)
    this.name = 'MaterialError'
  }
}

/** The most of a material the exam generator reads, in characters. */
export const MATERIAL_LIMIT = 24_000
const MIN_WORDS = 80
const PDF_MAX_PAGES = 12
const MAX_RESPONSE_BYTES = 256 * 1024
const CACHE_MS = 2 * 24 * 60 * 60 * 1000

const BLOCKED_HOSTS = /(^|\.)(localhost|local|internal|intranet|home|lan|corp)$/i
const SPECIAL_IPS = new BlockList()
for (const [address, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3],
] as const)
  SPECIAL_IPS.addSubnet(address, prefix)
for (const [address, prefix] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as const)
  SPECIAL_IPS.addSubnet(address, prefix, 'ipv6')

const GLOBAL_IPV6 = new BlockList()
GLOBAL_IPV6.addSubnet('2000::', 3, 'ipv6')
GLOBAL_IPV6.addSubnet('::ffff:0:0', 96, 'ipv6')

/** Whether an IP address is on the public internet: not private, loopback, link-local, shared, multicast or reserved. */
export function isPublicIp(ip: string): boolean {
  const version = isIP(ip)
  if (version === 4) return !SPECIAL_IPS.check(ip)
  return version === 6 && !ip.includes('%') && GLOBAL_IPV6.check(ip, 'ipv6') && !SPECIAL_IPS.check(ip, 'ipv6')
}

/**
 * Checks a link a teacher pasted before anything fetches it: http or https only, on the default port, with no
 * user name or password, and a host that is a public address or a name whose every address is public.
 */
export async function checkLink(raw: string, resolve: (host: string) => Promise<string[]> = addressesOf): Promise<URL> {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    throw new MaterialError('url')
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) throw new MaterialError('url')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host)) {
    if (!isPublicIp(host)) throw new MaterialError('url')
    return url
  }
  const name = host.replace(/\.$/, '')
  if (!name.includes('.') || BLOCKED_HOSTS.test(name)) throw new MaterialError('url')
  const addresses = await resolve(host).catch(() => [])
  if (!addresses.length) throw new MaterialError('unreachable')
  if (!addresses.every(isPublicIp)) throw new MaterialError('url')
  return url
}

const addressesOf = async (host: string) => (await lookup(host, { all: true })).map((a) => a.address)

/** Markdown as the exam generator should read it: no images, links as their text, no angle brackets, no runs of blank lines, at most `MATERIAL_LIMIT` characters. */
export function plain(markdown: string): string {
  const text = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[<>]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return text.length <= MATERIAL_LIMIT ? text : text.slice(0, text.lastIndexOf(' ', MATERIAL_LIMIT))
}

type Scraped = {
  success?: boolean
  code?: string
  data?: { markdown?: string; warning?: string; metadata?: { title?: string | string[]; statusCode?: number; contentType?: string; numPages?: number } }
}

const timedOut = (error: unknown, signal: AbortSignal) => signal.aborted || (error instanceof Error && error.name === 'TimeoutError')

async function readScraped(response: Response): Promise<Scraped> {
  if (!response.body) return {}
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let json = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > MAX_RESPONSE_BYTES) {
        void reader.cancel().catch(() => undefined)
        throw new MaterialError('large')
      }
      json += decoder.decode(value, { stream: true })
    }
    return (JSON.parse(json + decoder.decode()) as Scraped | null) ?? {}
  } finally {
    reader.releaseLock()
  }
}

/**
 * Reads a teacher's link with Firecrawl's scrape: the main content as markdown, a PDF through its PDF parser, a copy
 * up to two days old from Firecrawl's cache when there is one, and Firecrawl's check for instructions hidden in the
 * page. Material is refused when the check finds instructions or returns a warning. Throws a `MaterialError`.
 */
export async function readMaterial(link: string, key: string, deadline = Infinity): Promise<Material> {
  const url = await checkLink(link)
  const timeout = Math.min(25_000, deadline - Date.now())
  if (timeout <= 0) throw new MaterialError('slow')
  const signal = AbortSignal.timeout(timeout)
  const response = await fetch('https://api.firecrawl.dev/v2/scrape', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      url: url.href,
      formats: ['markdown'],
      onlyMainContent: true,
      parsers: [{ type: 'pdf', maxPages: PDF_MAX_PAGES }],
      maxAge: CACHE_MS,
      checkPromptInjection: true,
      blockAds: true,
      timeout: Math.min(20_000, timeout),
    }),
    signal,
  }).catch((error: unknown) => {
    throw new MaterialError(timedOut(error, signal) ? 'slow' : 'busy')
  })
  const problem = response.status === 402 || response.status === 429 ? 'busy' : response.status === 408 ? 'slow' : null
  if (problem) {
    void response.body?.cancel().catch(() => undefined)
    throw new MaterialError(problem)
  }
  const body = await readScraped(response).catch((error: unknown): Scraped => {
    if (error instanceof MaterialError) throw error
    if (timedOut(error, signal)) throw new MaterialError('slow')
    return {}
  })
  if (response.status === 403 && body.code === 'SCRAPE_PROMPT_INJECTION_DETECTED') throw new MaterialError('refused')
  if (body.code === 'SCRAPE_TIMEOUT') throw new MaterialError('slow')
  if (response.status >= 500) throw new MaterialError('busy')
  if (!response.ok || body.success === false) throw new MaterialError('unreachable')
  if (body.data?.warning) throw new MaterialError('refused')
  const metadata = body.data?.metadata
  if (metadata?.statusCode && metadata.statusCode >= 400) throw new MaterialError('unreachable')
  const markdown = plain(body.data?.markdown ?? '')
  const words = markdown.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length
  if (words < MIN_WORDS) throw new MaterialError('short')
  const title = ([metadata?.title].flat()[0] ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) || url.hostname
  const pdf = /pdf/i.test(metadata?.contentType ?? '') || !!metadata?.numPages || /\.pdf$/i.test(url.pathname)
  return { url: url.href, title, markdown, words, pdf }
}
