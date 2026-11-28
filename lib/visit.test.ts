import { describe, expect, it } from 'vitest'
import { type ExamQuestion, newPupil, type PupilRecord } from './pupils'
import { visitQuestion } from './visit'

const missed = (index: number, learned = false): ExamQuestion => ({
  index,
  examiner: 'Seu Porquê',
  question: `Pergunta ${index}?`,
  alternatives: [],
  marked: [],
  answer: 'Isso eu ainda não sei.',
  right: false,
  learned,
})
const pupil: PupilRecord = {
  ...newPupil('a', 'Nina', 'Fases da Lua', 'purple'),
  notebook: [1, 2, 3].map((n) => ({ n, text: `Fato ${n}.` })),
  sealed: 'sealed',
  failed: [missed(1), missed(4)],
}

describe('visitQuestion', () => {
  it('brings the first open question of the last exam after every fifth lesson turn that noted a fact', () => {
    expect([4, 5, 6, 10].map((turns) => visitQuestion(pupil, turns))).toEqual([null, 1, null, 1])
  })
  it('never asks a question twice in visits, nor one learned after the exam', () => {
    expect(visitQuestion({ ...pupil, visited: [1] }, 5)).toBe(4)
    expect(visitQuestion({ ...pupil, failed: [missed(1, true), missed(4)], visited: [4] }, 5)).toBeNull()
  })
  it('needs a sealed exam and three taught facts', () => {
    expect(visitQuestion({ ...pupil, sealed: null }, 5)).toBeNull()
    expect(visitQuestion({ ...pupil, notebook: pupil.notebook.slice(0, 2) }, 5)).toBeNull()
    expect(visitQuestion({ ...pupil, notebook: [...pupil.notebook.slice(0, 2), { n: 3, text: 'Palpite.', from: [1, 2] }] }, 5)).toBeNull()
  })
  it('has nothing to bring when every question was right', () => expect(visitQuestion({ ...pupil, failed: [] }, 5)).toBeNull())
})
