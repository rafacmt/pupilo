import { expect, it } from 'vitest'
import { truncateMessage } from './message'

it('keeps a whole code point that fits and drops one that would be split', () => {
  const prefix = 'a'.repeat(498)
  expect(truncateMessage(`${prefix}🙂b`)).toBe(`${prefix}🙂`)
  expect(truncateMessage(`${prefix}a🙂`)).toBe(`${prefix}a`)
})

it('keeps up to 500 single-unit characters', () => {
  expect(truncateMessage('oi')).toBe('oi')
  expect(truncateMessage('a'.repeat(501))).toBe('a'.repeat(500))
})
