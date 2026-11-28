import { afterEach, expect, it, vi } from 'vitest'
import { searchSources, toSources } from './sources'

afterEach(() => vi.unstubAllGlobals())

it('keeps only https results from the allowed sites', () => {
  const kept = toSources([
    { title: 'Fases da Lua', url: 'https://pt.wikipedia.org/wiki/Fase_lunar', description: 'A fase lunar…' },
    { title: 'Blog', url: 'https://example.com/lua', description: 'x' },
    { title: 'Falso', url: 'https://pt.wikipedia.org.example.com/a', description: 'x' },
    { title: 'Sem TLS', url: 'http://pt.wikipedia.org/wiki/Lua', description: 'x' },
    { title: 'Quebrado', url: 'não é url' },
  ])
  expect(kept.map((s) => s.url)).toEqual(['https://pt.wikipedia.org/wiki/Fase_lunar'])
})

it('flattens and shortens the snippet', () => {
  const [source] = toSources([{ title: 'Lua', url: 'https://todamateria.com.br/lua', description: `linha\n${'palavra '.repeat(60)}` }])
  expect(source.snippet).not.toContain('\n')
  expect(source.snippet.length).toBeLessThanOrEqual(201)
  expect(source.snippet.endsWith('…')).toBe(true)
})

it('asks Firecrawl for the allowed sites only, with the key in a header', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(Response.json({ success: true, data: { web: [{ title: 'Lua', url: 'https://pt.wikipedia.org/wiki/Lua', description: 'Satélite.' }] } }))
  vi.stubGlobal('fetch', fetch)
  expect(await searchSources('fases da lua', 'fc-test')).toEqual([{ title: 'Lua', url: 'https://pt.wikipedia.org/wiki/Lua', snippet: 'Satélite.' }])
  const [, init] = fetch.mock.calls[0]
  expect(init.headers.authorization).toBe('Bearer fc-test')
  expect(JSON.parse(init.body).includeDomains).toContain('pt.wikipedia.org')
})
