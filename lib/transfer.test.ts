import { expect, it } from 'vitest'
import { DRAWING_MAX } from './drawing'
import { newPupil, type PupilRecord } from './pupils'
import { exportPupil, fileName, importPupil } from './transfer'

const nina: PupilRecord = {
  ...newPupil('a', 'Nina', 'Fases da Lua', 'blue'),
  notebook: [
    { n: 1, text: 'A Lua gira em volta da Terra', how: 'typed' },
    { n: 2, text: 'A Lua muda de fase', from: [1] },
  ],
  pending: { text: 'A Lua muda de fase', from: [1] },
  chat: [
    { from: 'me', text: 'A Lua gira em volta da Terra', drawing: 'data:image/webp;base64,UklGRg==' },
    { from: 'pupil', text: 'Por que isso acontece?', steps: ['Anotou 1 fato'], seconds: 3 },
    {
      from: 'question',
      question: { index: 0, examiner: 'Seu Porquê', question: 'Q', alternatives: [{ fact: 1, text: 'A' }], marked: [1], answer: 'A', right: true },
    },
    { from: 'result', results: [true], known: ['Q'], unknown: [] },
  ],
  turn: 2,
  sealed: 'sealed-text',
  score: 1,
  scores: [1],
  doubts: ['Q2'],
  sources: [{ title: 'Lua', url: 'https://pt.wikipedia.org/wiki/Lua', snippet: 'A Lua' }],
  known: 'some',
  round: 2,
  examRounds: [1],
  previous: ['older-sealed-text'],
  invited: true,
  corrected: 1,
  failed: [{ index: 1, examiner: 'Dona Prova', question: 'Q2', alternatives: [], marked: [], answer: '', right: false, learned: true, ungraded: true }],
  taughtTurns: 5,
  visited: [1],
  offered: true,
  unsent: { text: 'A Lua', pasted: 0, spoken: false },
  archived: true,
  wearing: { glasses: 'juliet', leather: false, stickers: ['🚀', '🐶'], tabs: 'swallow', ribbon: true, teeth: false, patch: true, hat: true },
}

it('brings back the same pupil under a new id', () => {
  expect(importPupil(exportPupil(nina), 'b')).toEqual({ ...nina, id: 'b' })
})

it('brings back a pupil that was never taught', () => {
  const fresh = newPupil('a', 'Nina', 'Fases da Lua', 'blue')
  expect(importPupil(exportPupil(fresh), 'b')).toEqual({ ...fresh, id: 'b' })
})

it('keeps a fact and a guess with its origin', () => {
  const notebook: PupilRecord['notebook'] = [
    { n: 1, text: 'A Lua gira' },
    { n: 2, text: 'A Lua muda', from: [1] },
  ]
  expect(importPupil(exportPupil({ ...nina, notebook }), 'b')?.notebook).toEqual(notebook)
})

it('refuses what is not a pupil file', () => {
  expect(importPupil('not json', 'b')).toBeNull()
  expect(importPupil('[]', 'b')).toBeNull()
  expect(importPupil(JSON.stringify(nina), 'b')).toBeNull()
  expect(importPupil(JSON.stringify({ app: 'pupilo', version: 2, pupil: nina }), 'b')).toBeNull()
})

it('refuses a pupil with a field in the wrong shape', () => {
  const broken = (change: object) => importPupil(JSON.stringify({ app: 'pupilo', version: 1, pupil: { ...nina, ...change } }), 'b')
  expect(broken({ notebook: 'none' })).toBeNull()
  expect(broken({ color: 'black' })).toBeNull()
  expect(broken({ name: '' })).toBeNull()
  expect(broken({ topic: 'Pornografia' })).toBeNull()
  expect(broken({ name: 'x'.repeat(17) })).toBeNull()
  expect(broken({ doubts: undefined })).toBeNull()
  expect(broken({ chat: [{ from: 'teacher', text: 'x' }] })).toBeNull()
  expect(broken({ sources: [{ title: 'x', url: 'javascript:alert(1)', snippet: '' }] })).toBeNull()
  expect(broken({ sources: [{ title: 'x', url: 'https://', snippet: '' }] })).toBeNull()
  expect(broken({ wearing: { stickers: ['<b>'] } })).toBeNull()
  expect(broken({ wearing: { stickers: ['⭐', '⭐', '⭐', '⭐'] } })).toBeNull()
  expect(broken({ wearing: { tabs: 'heart' } })).toBeNull()
  expect(broken({ wearing: { glasses: 'monocle' } })).toBeNull()
  expect(broken({ chat: [{ from: 'me', text: 'x', drawing: 'https://example.com/a.png' }] })).toBeNull()
  expect(broken({ chat: [{ from: 'me', text: 'x', drawing: 'data:image/svg+xml;base64,PHN2Zz4=' }] })).toBeNull()
  expect(broken({ chat: [{ from: 'me', text: 'x', drawing: `data:image/webp;base64,${'A'.repeat(DRAWING_MAX)}` }] })).toBeNull()
})

it('drops fields the record does not have', () => {
  const text = JSON.stringify({ app: 'pupilo', version: 1, pupil: { ...nina, extra: 1 } })
  expect(importPupil(text, 'b')).toEqual({ ...nina, id: 'b' })
})

it('names the file after the pupil', () => {
  expect(fileName({ ...nina, name: 'Zé / 2' })).toBe('pupilo-Zé-2.json')
})
