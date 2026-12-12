import { expect, it } from 'vitest'
import { FACT_TEXT_LIMIT, NOTEBOOK_LIMIT } from './core/notebook'
import { type CachedSearch, type ClassPupil, cachedSources, factsBehind, gapsToLookUp } from './gapSources'

const gap = (question_no: number, missed: number, answered = 8, question: string | null = `Pergunta ${question_no}?`) => ({
  assignment_id: 'a1',
  question_no,
  question,
  missed,
  answered,
  untaught: 0,
})

it('looks up the three most missed questions with text, most missed first', () => {
  const picked = gapsToLookUp([gap(1, 2), gap(2, 7), gap(3, 0), gap(4, 5, 8, null), gap(5, 7), gap(6, 4)])
  expect(picked.map((g) => g.question_no)).toEqual([2, 5, 6])
})

const QUESTION = { ...gap(3, 2), question: 'Que gás a planta solta durante a fotossíntese?' }
const pupil = (accepted: boolean, facts: string[], round = 1): ClassPupil => ({
  assignment_id: 'a1',
  facts: facts.map((text) => ({ text })),
  attempts: [{ round, question_no: 3, accepted }],
})

it('shows the facts of the pupils that missed the question that share a word with it beyond the topic', () => {
  const pupils = [
    pupil(false, ['A fotossíntese solta gás carbônico.', 'A raiz puxa água do solo.']),
    pupil(false, ['A FOTOSSÍNTESE solta gás carbônico. ', 'A planta solta oxigênio.']),
    pupil(true, ['A planta solta oxigênio.', 'A planta solta oxigênio.']),
  ]
  expect(factsBehind(QUESTION, pupils, 'Fotossíntese')).toEqual([
    { text: 'A fotossíntese solta gás carbônico.', pupils: 2 },
    { text: 'A planta solta oxigênio.', pupils: 1 },
  ])
})

it('reads only the latest round and the same assignment', () => {
  const older = {
    ...pupil(false, ['A planta solta oxigênio.']),
    attempts: [
      { round: 1, question_no: 3, accepted: false },
      { round: 2, question_no: 3, accepted: true },
    ],
  }
  const other = { ...pupil(false, ['A planta solta oxigênio.']), assignment_id: 'a2' }
  expect(factsBehind(QUESTION, [older, other], 'Fotossíntese')).toEqual([])
})

it('ignores facts that only name the topic, and malformed entries', () => {
  expect(
    factsBehind(QUESTION, [{ ...pupil(false, ['A fotossíntese é legal.']), facts: [{ text: 'A fotossíntese é legal.' }, {}, { text: 3 }] }], 'Fotossíntese'),
  ).toEqual([])
})

it('skips null and non-object notebook entries without losing valid facts', () => {
  const text = 'A planta solta oxigênio.'
  const missed = { ...pupil(false, []), facts: [null, 'not a fact', { text }] }
  expect(factsBehind(QUESTION, [missed], 'Fotossíntese')).toEqual([{ text, pupils: 1 }])
})

it('processes at most the notebook limit and skips oversized facts', () => {
  const text = 'A planta solta oxigênio. '.padEnd(FACT_TEXT_LIMIT, 'a')
  const missed = pupil(false, [`${text}a`, ...Array<string>(NOTEBOOK_LIMIT - 2).fill('A raiz puxa água.'), text, 'A planta solta gás.'])
  expect(factsBehind(QUESTION, [missed], 'Fotossíntese')).toEqual([{ text, pupils: 1 }])
})

const NOW = Date.parse('2026-12-12T15:00:00Z')
const cached = (created_at: string, title: string, question = QUESTION.question): CachedSearch => ({
  assignment_id: 'a1',
  created_at,
  payload: { question_no: 3, question, topic: 'Fotossíntese', locale: 'pt', sources: [{ title, url: `https://pt.wikipedia.org/wiki/${title}`, snippet: '' }] },
})

it('reuses the newest search of the last day for the same question', () => {
  const cache = [cached('2026-12-12T10:00:00Z', 'Velha'), cached('2026-12-12T12:00:00Z', 'Nova'), cached('2026-12-11T12:00:00Z', 'Vencida')]
  expect(cachedSources(cache, QUESTION, 'Fotossíntese', 'pt', NOW)?.[0].title).toBe('Nova')
  expect(cachedSources([cached('2026-12-11T12:00:00Z', 'Vencida')], QUESTION, 'Fotossíntese', 'pt', NOW)).toBeUndefined()
  expect(cachedSources([cached('2026-12-12T12:00:00Z', 'Outra', 'Outra pergunta?')], QUESTION, 'Fotossíntese', 'pt', NOW)).toBeUndefined()
})

it('does not reuse sources for a different locale or assignment topic', () => {
  const cache = [cached('2026-12-12T12:00:00Z', 'Em português')]
  expect(cachedSources(cache, QUESTION, 'Fotossíntese', 'en', NOW)).toBeUndefined()
  expect(cachedSources(cache, QUESTION, 'Respiração', 'pt', NOW)).toBeUndefined()
})

it('only returns cached links that pass the fresh source URL rules', () => {
  const row = cached('2026-12-12T12:00:00Z', 'Fotossíntese')
  const valid = { title: 'Fotossíntese', url: 'https://pt.wikipedia.org/wiki/Fotoss%C3%ADntese', snippet: '' }
  row.payload.sources = [
    { ...valid, url: 'http://pt.wikipedia.org/wiki/Fotoss%C3%ADntese' },
    { ...valid, url: 'https://example.com/fotossintese' },
    { ...valid, url: 'https://en.wikipedia.org/wiki/Photosynthesis' },
    { ...valid, url: 'https://pt.wikipedia.org/wiki/Ficheiro:Planta.jpg' },
    { ...valid, url: 'https://pt.wikipedia.org/wiki/%' },
    null,
    valid,
  ]
  expect(cachedSources([row], QUESTION, 'Fotossíntese', 'pt', NOW)).toEqual([valid])
})
