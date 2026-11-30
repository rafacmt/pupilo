import { expect, it } from 'vitest'
import { usedFacts } from './doubts'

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
