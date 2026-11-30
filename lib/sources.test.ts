import { afterEach, expect, it, vi } from 'vitest'
import { excerptOf, isArticle, marked, queryFor, relevance, searchSources, siteName, siteNames, toSources } from './sources'

afterEach(() => vi.unstubAllGlobals())

const QUESTION = 'Where does most of the mass of a plant come from?'

it('adds the topic to the question unless the question already names it', () => {
  expect(queryFor(QUESTION, 'Photosynthesis', 'en')).toBe(`${QUESTION} Photosynthesis`)
  expect(queryFor('Why do plants need light?', 'plant', 'en')).toBe('Why do plants need light?')
  expect(queryFor('Fases da Lua', 'fases da lua', 'pt')).toBe('Fases da Lua')
  expect(queryFor('Por que a Lua muda?', 'Fases da Lua', 'pt')).toBe('Por que a Lua muda? Fases da Lua')
  expect(queryFor('  fases  ', undefined, 'pt')).toBe('fases')
})

it('drops Wikipedia pages under a namespace and keeps articles', () => {
  expect(isArticle('https://pt.wikipedia.org/wiki/Ficheiro:Osmundastrum_cinnamomeum.jpg')).toBe(false)
  expect(isArticle('https://pt.wikipedia.org/wiki/Usu%C3%A1rio_Discuss%C3%A3o:Ederporto')).toBe(false)
  expect(isArticle('https://pt.wikipedia.org/wiki/Usu%C3%A1rio_Discuss%C3%A3o:Dbastro/Arquivo_2020')).toBe(false)
  expect(isArticle('https://en.wikipedia.org/wiki/Category:Photosynthesis')).toBe(false)
  expect(isArticle('https://en.wikipedia.org/wiki/Talk:Photosynthesis')).toBe(false)
  expect(isArticle('https://en.wikipedia.org/wiki/Special:Search')).toBe(false)
  expect(isArticle('https://pt.wikipedia.org/wiki/Predefini%C3%A7%C3%A3o:Bot%C3%A2nica')).toBe(false)
  expect(isArticle('https://en.wikipedia.org/wiki/Photosynthesis')).toBe(true)
  expect(isArticle('https://en.wikipedia.org/wiki/Star_Wars:_Episode_IV')).toBe(true)
  expect(isArticle('https://www.todamateria.com.br/fotossintese/')).toBe(true)
})

it('scores title words above snippet words and gives zero to a result off the topic', () => {
  const onTitle = relevance({ title: 'Photosynthesis', description: 'How plants make sugar.' }, QUESTION, 'Photosynthesis', 'en')
  const inSnippet = relevance({ title: 'Biology', description: 'Photosynthesis in plants.' }, QUESTION, 'Photosynthesis', 'en')
  expect(onTitle).toBeGreaterThan(inSnippet)
  expect(inSnippet).toBeGreaterThan(0)
  expect(relevance({ title: 'Impacto econômico da guerra no Irã em 2026', description: 'Petróleo.' }, QUESTION, 'Photosynthesis', 'en')).toBe(0)
  expect(relevance({ title: 'História do computador', description: 'Máquinas.' }, 'Por que a Lua muda de forma?', 'Fases da Lua', 'pt')).toBe(0)
  expect(relevance({ title: 'Plant mass', description: 'Most of a plant comes from air.' }, QUESTION, undefined, 'en')).toBeGreaterThan(0)
})

it('keeps relevant articles from the sites of the language, best first, and nothing when none is relevant', () => {
  const results = [
    { title: 'Ficheiro:Osmundastrum cinnamomeum', url: 'https://pt.wikipedia.org/wiki/Ficheiro:Osmundastrum.jpg', description: 'fern plant' },
    { title: 'Fotossíntese', url: 'https://pt.wikipedia.org/wiki/Fotoss%C3%ADntese', description: 'Processo das plantas.' },
    { title: 'Biology', url: 'https://en.wikipedia.org/wiki/Biology', description: 'Photosynthesis is one process plants use.' },
    { title: 'Photosynthesis', url: 'https://en.wikipedia.org/wiki/Photosynthesis', description: 'Plants turn light into sugar.' },
    { title: 'War economy', url: 'https://www.britannica.com/topic/war-economy', description: 'Oil prices.' },
    { title: 'Photosynthesis', url: 'https://example.com/photosynthesis', description: 'Plants.' },
    { title: 'Photosynthesis', url: 'http://en.wikipedia.org/wiki/Photosynthesis', description: 'Plants.' },
    { title: 'Photosynthesis', url: 'https://en.wikipedia.org.example.com/a', description: 'Plants.' },
  ]
  expect(toSources([{ title: 'Fotossíntese', url: 'https://meuartigo.brasilescola.uol.com.br/biologia/f.htm' }], 'Fotossíntese', undefined, 'pt')).toEqual([])
  expect(toSources(results, QUESTION, 'Photosynthesis', 'en').map((s) => s.url)).toEqual([
    'https://en.wikipedia.org/wiki/Photosynthesis',
    'https://en.wikipedia.org/wiki/Biology',
  ])
  expect(toSources(results.slice(4, 5), QUESTION, 'Photosynthesis', 'en')).toEqual([])
})

it('flattens and shortens the snippet', () => {
  const [source] = toSources([{ title: 'Lua', url: 'https://todamateria.com.br/lua', description: `linha\n${'palavra '.repeat(60)}` }], 'lua', undefined, 'pt')
  expect(source.snippet).not.toContain('\n')
  expect(source.snippet.length).toBeLessThanOrEqual(201)
  expect(source.snippet.endsWith('…')).toBe(true)
})

it('asks Firecrawl for the sites of the language, with the topic in the query and the key in a header', async () => {
  const fetch = vi.fn().mockResolvedValue(
    Response.json({
      success: true,
      data: { web: [{ title: 'Photosynthesis', url: 'https://en.wikipedia.org/wiki/Photosynthesis', description: 'Plants.' }] },
    }),
  )
  vi.stubGlobal('fetch', fetch)
  expect(await searchSources(QUESTION, 'Photosynthesis', 'en', 'fc-test')).toEqual([
    { title: 'Photosynthesis', url: 'https://en.wikipedia.org/wiki/Photosynthesis', snippet: 'Plants.' },
  ])
  const [, init] = fetch.mock.calls[0]
  const body = JSON.parse(init.body)
  expect(init.headers.authorization).toBe('Bearer fc-test')
  expect(body.query).toBe(`${QUESTION} Photosynthesis`)
  expect(body.includeDomains).toContain('en.wikipedia.org')
  expect(body.includeDomains).not.toContain('pt.wikipedia.org')
  expect(body.country).toBe('US')
})

it('names the site of a source, in either language, and the sites of a language', () => {
  expect(siteName('https://www.britannica.com/science/photosynthesis')).toBe('Britannica')
  expect(siteName('https://pt.wikipedia.org/wiki/Lua')).toBe('Wikipédia')
  expect(siteName('https://www.example.com/a')).toBe('example.com')
  expect(siteNames('en')).toContain('Simple English Wikipedia')
})

const PAGE = `[Jump to content](https://en.wikipedia.org/wiki/Photosynthesis#bodyContent)

![](https://thumb.wikimedia.org/a.png)

- [Introduction](https://www.britannica.com/science/photosynthesis)

Photosynthesis[\\[note 1\\]](https://en.wikipedia.org/wiki/Photosynthesis#cite_note-2) is how organisms turn light into chemical energy. It happens in many living things, from tiny cells to tall trees.

Sea water covers most of the planet and holds many kinds of fish, which swim in schools of hundreds.

Most of the **mass** of a [plant](https://en.wikipedia.org/wiki/Plant) comes from carbon dioxide in the air.[12] Water adds hydrogen to the sugars the plant builds. Minerals from the soil add very little.`

it('picks the passage of a page that shares the most words with the question, as plain prose', () => {
  const excerpt = excerptOf(PAGE, QUESTION, 'Photosynthesis', 'en')
  expect(excerpt).toBe(
    'Most of the mass of a plant comes from carbon dioxide in the air. Water adds hydrogen to the sugars the plant builds. Minerals from the soil add very little.',
  )
  expect(
    excerptOf('Sea water covers the planet and holds many kinds of fish, which swim together in schools of hundreds.', QUESTION, 'Photosynthesis', 'en'),
  ).toBeUndefined()
})

it('marks the words of the question and the topic, ignoring case, accents and function words', () => {
  const pieces = marked('Most of a plant’s mass.', QUESTION, 'Photosynthesis', 'en')
  expect(pieces.filter((p) => p.match).map((p) => p.text)).toEqual(['Most', 'plant', 'mass'])
  expect(pieces.map((p) => p.text).join('')).toBe('Most of a plant’s mass.')
  expect(
    marked('A fotossíntese', 'fotossintese', undefined, 'pt')
      .filter((p) => p.match)
      .map((p) => p.text),
  ).toEqual(['fotossíntese'])
})

it('uses the passage and the page image, and only an https image', () => {
  const [source, plain] = toSources(
    [
      {
        title: 'Photosynthesis',
        url: 'https://en.wikipedia.org/wiki/Photosynthesis',
        description: 'x',
        markdown: PAGE,
        metadata: { ogImage: 'https://upload.wikimedia.org/a.png' },
      },
      {
        title: 'Photosynthesis in plants',
        url: 'https://www.britannica.com/science/photosynthesis',
        description: 'Plants.',
        metadata: { ogImage: 'http://cdn.britannica.com/a.jpg' },
      },
    ],
    QUESTION,
    'Photosynthesis',
    'en',
  )
  expect(source.snippet.startsWith('Most of the mass')).toBe(true)
  expect(source.image).toBe('https://upload.wikimedia.org/a.png')
  expect(plain.snippet).toBe('Plants.')
  expect(plain).not.toHaveProperty('image')
})
