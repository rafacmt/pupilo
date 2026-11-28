import { expect, it } from 'vitest'
import { because } from './lines'

it('names the facts a guess came from', () => {
  expect(because([2])).toBe('por causa do 2')
  expect(because([1, 2])).toBe('por causa do 1 e do 2')
  expect(because([1, 2, 3])).toBe('por causa do 1, do 2 e do 3')
})
