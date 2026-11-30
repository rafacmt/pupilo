import { expect, it } from 'vitest'
import { because, linesFor, NOTED } from './lines'

it('names the facts a guess came from', () => {
  expect(because([2])).toBe('por causa do 2')
  expect(because([1, 2])).toBe('por causa do 1 e do 2')
  expect(because([1, 2, 3])).toBe('por causa do 1, do 2 e do 3')
})

it('has every line in English too, with the same rules', () => {
  const en = linesFor('en')
  expect(linesFor('pt').NOTED).toBe(NOTED)
  expect(en.because([1, 2])).toBe('because of 1 and 2')
  expect(en.wrongGuess([3, 4])).toBe("Oh, so that's not it. I joined 3 and 4. Which of the two did I get wrong?")
  expect(en.NOTED).toHaveLength(NOTED.length)
  for (const line of [...en.NOTED, ...en.DIDNT_GET, ...en.REACTIONS]) expect(line).not.toMatch(/[ãçéêíóõú]/)
  expect(en.EMPTY.every((l) => l.includes('{tema}'))).toBe(true)
})
