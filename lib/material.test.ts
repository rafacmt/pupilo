import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkLink, isPublicIp, MATERIAL_LIMIT, MaterialError, plain, readMaterial } from './material'

afterEach(() => vi.unstubAllGlobals())

const words = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(' ')
const problemOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'none',
    (error) => (error instanceof MaterialError ? error.problem : 'other'),
  )

describe('isPublicIp', () => {
  it.each([
    '10.0.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.5.4',
    '192.168.1.1',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '192.0.2.1',
    '192.88.99.1',
    '198.51.100.1',
    '203.0.113.1',
    '::1',
    '::',
    '0:0:0:0:0:0:0:1',
    'fc00::1',
    'fd12::1',
    'fe80::1',
    'fec0::1',
    '64:ff9b:1::1',
    '2001:0db8::1',
    '2001:2::1',
    '2002::1',
    '3fff::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '0:0:0:0:0:ffff:7f00:1',
  ])('refuses %s', (ip) => expect(isPublicIp(ip)).toBe(false))
  it.each(['8.8.8.8', '200.147.67.142', '2606:4700::1111', '::ffff:8.8.8.8', '::ffff:808:808'])('accepts %s', (ip) => expect(isPublicIp(ip)).toBe(true))
})

describe('checkLink', () => {
  const resolve = (map: Record<string, string[]>) => async (host: string) => map[host] ?? []

  it('accepts a public page and a public PDF', async () => {
    const r = resolve({ 'escola.example.org': ['200.147.67.142'] })
    expect((await checkLink(' https://escola.example.org/aula.pdf ', r)).href).toBe('https://escola.example.org/aula.pdf')
    expect((await checkLink('http://8.8.8.8/texto', r)).hostname).toBe('8.8.8.8')
  })

  it.each([
    'file:///etc/passwd',
    'ftp://escola.example.org/a',
    'javascript:alert(1)',
    'gopher://escola.example.org',
    'https://user:pw@escola.example.org/',
    'https://escola.example.org:8080/',
    'http://localhost/',
    'http://intranet/',
    'http://printer.local/',
    'http://printer.local./',
    'http://127.0.0.1/',
    'http://[::1]/',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.5/',
    'nada disso',
  ])('refuses %s', async (link) => {
    expect(await problemOf(checkLink(link, resolve({ 'escola.example.org': ['200.147.67.142'] })))).toBe('url')
  })

  it('refuses a name that resolves to a private address', async () => {
    expect(await problemOf(checkLink('https://rebind.example.org/', resolve({ 'rebind.example.org': ['200.147.67.142', '10.0.0.1'] })))).toBe('url')
  })

  it('says a name that does not resolve is unreachable', async () => {
    expect(await problemOf(checkLink('https://nowhere.example.org/', resolve({})))).toBe('unreachable')
  })
})

describe('plain', () => {
  it('drops images, link targets and angle brackets and keeps the text', () => {
    expect(plain('# Aula\n\n\n\n![foto](https://x/y.png) A [folha](https://x/f) faz fotossíntese.')).toBe('# Aula\n\n A folha faz fotossíntese.')
    expect(plain('a <<script>script> b')).toBe('a scriptscript b')
  })

  it('cuts long material at a word', () => {
    const text = plain(words(10_000))
    expect(text.length).toBeLessThanOrEqual(MATERIAL_LIMIT)
    expect(text.endsWith(' ')).toBe(false)
  })
})

describe('readMaterial', () => {
  const link = 'https://8.8.8.8/aula.pdf'
  const answer = (status: number, body: object) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status })))

  it('asks Firecrawl for the main content, the PDF parser, the cache and the injection check', async () => {
    answer(200, { success: true, data: { markdown: words(120), metadata: { title: 'Fotossíntese', statusCode: 200, numPages: 3 } } })
    const material = await readMaterial(link, 'fc-test')
    expect(material).toMatchObject({ url: link, title: 'Fotossíntese', words: 120, pdf: true })
    const [endpoint, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit]
    expect(endpoint).toBe('https://api.firecrawl.dev/v2/scrape')
    expect(JSON.parse(String(init.body))).toMatchObject({
      url: link,
      formats: ['markdown'],
      onlyMainContent: true,
      parsers: [{ type: 'pdf', maxPages: 12 }],
      maxAge: 172_800_000,
      checkPromptInjection: true,
    })
  })

  it.each([
    [403, { success: false, code: 'SCRAPE_PROMPT_INJECTION_DETECTED' }, 'refused'],
    [408, { success: false, code: 'SCRAPE_TIMEOUT' }, 'slow'],
    [402, { success: false, code: 'insufficient_credits' }, 'busy'],
    [429, { error: 'rate' }, 'busy'],
    [500, { success: false }, 'busy'],
    [400, { success: false }, 'unreachable'],
    [200, { success: true, data: { markdown: words(200), metadata: { statusCode: 404 } } }, 'unreachable'],
    [200, { success: true, data: { markdown: words(20), metadata: { statusCode: 200 } } }, 'short'],
  ])('answers %i %j as %s', async (status, body, problem) => {
    answer(status, body)
    expect(await problemOf(readMaterial(link, 'fc-test'))).toBe(problem)
  })

  it('never calls Firecrawl for a refused link', async () => {
    answer(200, {})
    expect(await problemOf(readMaterial('http://127.0.0.1/admin', 'fc-test'))).toBe('url')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('reports a timeout reading the response body as slow', async () => {
    const body = new ReadableStream({
      start(controller) {
        controller.error(new DOMException('time elapsed', 'TimeoutError'))
      },
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)))
    expect(await problemOf(readMaterial(link, 'fc-test'))).toBe('slow')
  })

  it('cancels an oversized Firecrawl stream before reading its remaining chunks', async () => {
    const cancel = vi.fn()
    let chunks = 0
    const body = new ReadableStream({
      pull(controller) {
        if (chunks === 8) return controller.close()
        chunks++
        controller.enqueue(new Uint8Array(64 * 1024))
      },
      cancel,
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)))
    expect(await problemOf(readMaterial(link, 'fc-test'))).toBe('large')
    expect(cancel).toHaveBeenCalledOnce()
    expect(chunks).toBeLessThan(8)
  })
})
