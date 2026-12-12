import { expect, it, vi } from 'vitest'
import { newPupil, type PupilRecord } from './pupils'
import { exportPupil, fileName, importPupil, MAX_BYTES, readPupilFile } from './transfer'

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
    { from: 'result', results: [true], known: ['Q'], unknown: [], predicted: 1, said: 'Terminei.' },
  ],
  turn: 2,
  sealed: 'sealed-text',
  previous: ['older-sealed-text'],
  score: 1,
  round: 2,
  attempts: [{ round: 1, score: 1, day: '2026-11-30', author: 'model', predicted: 1 }],
  doubts: ['Q2'],
  sources: [{ title: 'Lua', url: 'https://pt.wikipedia.org/wiki/Lua', snippet: 'A Lua' }],
  known: 'some',
  invited: true,
  failed: [{ index: 1, examiner: 'Dona Prova', question: 'Q2', alternatives: [], marked: [], answer: '', right: false }],
  days: ['2026-11-30'],
  ownWords: 1,
  sourceRead: 'taught',
  headOnly: true,
  context: { text: 'A Lua gira em volta da Terra', facts: [1] },
}

it('carries a pupil to another browser under a new id, without any sealed exam', () => {
  const text = exportPupil(nina)
  expect(text).not.toContain('sealed-text')
  expect(importPupil(text, 'b')).toEqual({ ...nina, id: 'b', sealed: null, previous: undefined })
})

it('refuses a file that is not a pupil, or that brings a sealed exam, a bad drawing, a non-https source or a refused topic', () => {
  const file = JSON.parse(exportPupil(nina))
  const changed = (pupil: object) => JSON.stringify({ ...file, pupil: { ...file.pupil, ...pupil } })
  expect(importPupil('{', 'b')).toBeNull()
  expect(importPupil('{"app":"other","version":1}', 'b')).toBeNull()
  expect(importPupil(changed({ sealed: 'x' }), 'b')).toBeNull()
  expect(importPupil(changed({ previous: ['x'] }), 'b')).toBeNull()
  expect(importPupil(changed({ chat: [{ from: 'me', text: 'a', drawing: 'https://example.com/a.png' }] }), 'b')).toBeNull()
  expect(importPupil(changed({ sources: [{ title: 't', url: 'javascript:alert(1)', snippet: '' }] }), 'b')).toBeNull()
  expect(importPupil(changed({ topic: 'putaria' }), 'b')).toBeNull()
})

it('names the file after the pupil', () => expect(fileName({ ...nina, name: 'Nina Lua!' })).toBe('pupilo-Nina-Lua-.json'))

it('reads a pupil exported with more than two megabytes of lesson history', async () => {
  const record = {
    ...newPupil('p', 'N', 'T', 'blue'),
    chat: Array.from({ length: 4210 }, () => ({ from: 'me' as const, text: 'a'.repeat(490) })),
  }
  const file = new File([exportPupil(record)], fileName(record))
  expect(file.size).toBeGreaterThan(2_000_000)
  expect(await readPupilFile(file, 'imported')).toEqual({ ...record, id: 'imported' })
})

it('refuses a file over the read limit before reading its contents', async () => {
  const file = new File([new Uint8Array(MAX_BYTES + 1)], 'large.json')
  const read = vi.spyOn(file, 'text')
  expect(await readPupilFile(file, 'b')).toBe('tooLarge')
  expect(read).not.toHaveBeenCalled()
})

it('distinguishes an unreadable file from an invalid pupil', async () => {
  const file = new File(['{}'], 'pupil.json')
  expect(await readPupilFile(file, 'b')).toBe('notPupil')
  vi.spyOn(file, 'text').mockRejectedValue(new DOMException('File unavailable', 'NotReadableError'))
  expect(await readPupilFile(file, 'b')).toBe('unreadable')
})

it('round trips a drawing rewrite and a selected crop, with links back to their own conversation', () => {
  const drawing = 'data:image/webp;base64,UklGRg=='
  const part = { source: 0, box: { x: 0.5, y: 0.25, w: 0.4, h: 0.4 } }
  const pupil: PupilRecord = {
    ...nina,
    chat: [
      { from: 'me', text: 'Two shapes.', drawing },
      { from: 'pupil', text: 'What is this here?', drawing, drawingPart: part },
      { from: 'me', text: 'That is the box.', replyToDrawing: 1 },
    ],
    drawingQuestion: 1,
    rewrite: { source: 2, drawing: null },
  }
  const result = importPupil(exportPupil(pupil), 'b')
  expect(result?.chat).toEqual(pupil.chat)
  expect(result?.rewrite).toEqual(pupil.rewrite)
  expect(result?.drawingQuestion).toBe(1)
  const withRef = (source: number) => ({
    ...pupil,
    chat: [...pupil.chat, { from: 'pupil' as const, text: 'What is this?', drawing, drawingPart: { ...part, source } }],
  })
  expect(importPupil(exportPupil(withRef(10)), 'b')).toBeNull()
  expect(importPupil(exportPupil(withRef(1)), 'b')).toBeNull()
  expect(importPupil(exportPupil({ ...pupil, rewrite: { source: 0, drawing: 'https://example.com/image' } }), 'b')).toBeNull()
})

it('leaves the link to a Pupilo Escola class out of the file and refuses a file that has one', () => {
  const linked = { ...nina, escola: { pupil: '11111111-1111-1111-1111-111111111111' } }
  const text = exportPupil(linked)
  expect(text).not.toContain('escola')
  expect(importPupil(text, 'b')?.escola).toBeUndefined()
  const forged = JSON.parse(text)
  forged.pupil.escola = linked.escola
  expect(importPupil(JSON.stringify(forged), 'c')).toBeNull()
})
