import { expect, it } from 'vitest'
import { because, finishedLine } from './lines'

it('names the facts a guess came from', () => {
  expect(because([2])).toBe('por causa do 2')
  expect(because([1, 2])).toBe('por causa do 1 e do 2')
  expect(because([1, 2, 3])).toBe('por causa do 1, do 2 e do 3')
})

it('varies the line after an exam and keeps it to how many questions were missed', () => {
  for (const failed of [0, 1, 2, 3, 4, 6]) {
    const versions = new Set([0, 0.5, 0.99, 1].map((roll) => finishedLine(failed, roll)))
    expect(versions.size).toBe(3)
  }
  expect(finishedLine(4, 0)).toContain('4 dúvidas')
})
