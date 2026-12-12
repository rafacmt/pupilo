import { expect, it } from 'vitest'
import { newPupil, type PupilRecord } from '../../lib/pupils'
import { sheetOf } from './sheet'

const question = {
  index: 0,
  examiner: 'Seu Porquê',
  question: 'O que a Lua reflete?',
  alternatives: [{ fact: 1, text: 'A Lua reflete a luz do Sol.' }],
  marked: [1],
  answer: 'A Lua reflete a luz do Sol.',
  right: true,
}
const pupil: PupilRecord = {
  ...newPupil('a', 'Nina', 'Fases da Lua', 'blue'),
  notebook: [
    { n: 1, text: 'A Lua reflete a luz do Sol.', how: 'typed' },
    { n: 2, text: 'a Lua brilha', from: [1] },
  ],
  chat: [
    { from: 'question', question: { ...question, question: 'Da primeira prova?' } },
    { from: 'result', results: [true], known: [], unknown: [] },
    { from: 'question', question: { ...question, question: 'Visita', ungraded: true } },
    { from: 'question', question },
    { from: 'result', results: [true], known: [], unknown: [] },
    { from: 'question', question: { ...question, question: 'Dúvida perguntada de novo?' } },
  ],
  attempts: [{ round: 1, score: 4, day: '2026-11-28', author: 'team', predicted: 3 }],
  doubts: ['Por que a Lua muda?'],
}

it('lists the exams, the questions of the latest exam with the facts marked, the doubts and the taught facts', () => {
  expect(sheetOf(pupil)).toEqual({
    name: 'Nina',
    topic: 'Fases da Lua',
    attempts: [{ round: 1, review: false, day: '2026-11-28', score: 4, predicted: 3, author: 'team' }],
    questions: [{ question: 'O que a Lua reflete?', right: true, facts: [1] }],
    doubts: ['Por que a Lua muda?'],
    facts: [{ n: 1, text: 'A Lua reflete a luz do Sol.', how: 'typed' }],
    bncc: ['EF08CI12'],
    bnccGaps: [],
  })
})

it('tags missed questions with BNCC codes without returning skill text', () => {
  const missed = {
    ...pupil,
    chat: [{ from: 'question', question: { ...question, question: 'Por que existe o inverno?', right: false } }, ...pupil.chat.slice(1, 2)],
  } as PupilRecord
  expect(sheetOf(missed).bnccGaps).toEqual(['EF08CI13'])
})

it('does not count a doubt retry as a missed question of the next exam', () => {
  const missed = { ...question, question: 'Por que existe o inverno?', right: false, learned: true }
  const latest = Array.from({ length: 6 }, (_, index) => ({ ...question, index, question: `Pergunta ${index + 1} da segunda prova` }))
  const record: PupilRecord = {
    ...pupil,
    chat: [
      { from: 'question', question: missed },
      { from: 'result', results: [false], known: [], unknown: [missed.question] },
      { from: 'system', text: 'O examinador perguntou de novo.' },
      { from: 'question', question: missed },
      { from: 'pupil', text: 'Agora eu soube responder.' },
      { from: 'system', text: 'A prova começou.' },
      ...latest.map((question) => ({ from: 'question' as const, question })),
      { from: 'result', results: latest.map((q) => q.right), known: latest.map((q) => q.question), unknown: [] },
    ],
  }
  const sheet = sheetOf(record)
  expect(sheet.bnccGaps).toEqual([])
  expect(sheet.questions.map((q) => q.question)).toEqual(latest.map((q) => q.question))
})

it('never carries a criterion, an alternative, an answer or the sealed exam, even when the record holds one', () => {
  const leaky = {
    ...pupil,
    sealed: 'segredo',
    criterion: 'resposta certa',
    chat: [
      { from: 'question', question: { ...question, criterion: 'x' } },
      { from: 'result', results: [true], known: [], unknown: [] },
    ],
  } as PupilRecord
  const text = JSON.stringify(sheetOf(leaky))
  expect(sheetOf(leaky).questions).toHaveLength(1)
  for (const word of ['criterion', 'segredo', 'resposta certa', 'alternatives', 'answer']) expect(text).not.toContain(word)
})
