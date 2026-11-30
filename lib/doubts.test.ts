import { expect, it } from 'vitest'
import { returningDoubts, returningLine, usedFacts } from './doubts'
import { newPupil } from './pupils'

const notebook = [
  { n: 1, text: 'A Lua não tem luz própria.' },
  { n: 3, text: 'A Lua gira em volta da Terra.' },
  { n: 4, text: 'a Lua brilha', from: [1] },
]

it('names the facts the pupil used, by number and text', () => {
  expect(usedFacts([3], notebook)).toBe('Eu usei o fato 3 para responder: “A Lua gira em volta da Terra.”')
  expect(usedFacts([1, 3], notebook)).toBe('Eu usei os fatos 1 e 3 para responder: “A Lua não tem luz própria.” “A Lua gira em volta da Terra.”')
})

it('says when it used none, or when the facts it used are gone', () => {
  expect(usedFacts([], notebook)).toBe('Não achei nenhum fato do caderno para essa.')
  expect(usedFacts([9], notebook)).toBe('Eu usei o fato 9 para responder, e ele não está mais no caderno.')
})

it('uses the same words whatever the fact says', () => {
  const right = usedFacts([1], [{ n: 1, text: 'A Lua reflete a luz do Sol.' }])
  const wrong = usedFacts([1], [{ n: 1, text: 'A Lua tem luz própria.' }])
  expect(right.replace(/“.*”/, '')).toBe(wrong.replace(/“.*”/, ''))
})

it('brings the doubts back only on a day after the exam that left them', () => {
  const nina = { ...newPupil('a', 'Nina', 'Fases da Lua', 'blue'), doubts: ['A?', 'B?'], attempts: [{ round: 1, score: 4, day: '2026-11-28' }] }
  expect(returningDoubts(nina, '2026-11-28')).toBeNull()
  expect(returningDoubts(nina, '2026-11-30')).toEqual({ count: 2, day: '2026-11-28' })
  expect(returningDoubts({ ...nina, doubts: [] }, '2026-11-30')).toBeNull()
  expect(returningDoubts({ ...nina, attempts: [{ round: 1, score: 4 }] }, '2026-11-30')).toBeNull()
})

it('states the count and the exam day, nothing about time away', () => {
  expect(returningLine({ count: 2, day: '2026-11-28' })).toBe('Voltei com 2 dúvidas da prova de 28 de novembro.')
  expect(returningLine({ count: 1, day: '2026-11-03' })).toBe('Voltei com 1 dúvida da prova de 3 de novembro.')
})
