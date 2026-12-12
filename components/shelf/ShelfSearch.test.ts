import { expect, it } from 'vitest'
import { EXAMPLES } from '../../lib/examples'
import { levelOf } from '../../lib/levels'
import { shown } from './ShelfSearch'

const none = { doubts: false, levels: [] }
const [first, second] = EXAMPLES.pt

it('matches every word of the search on the name or the topic, without case or accents', () => {
  expect(shown(first, first.name.toUpperCase(), none)).toBe(true)
  expect(shown(first, first.topic.normalize('NFD').replace(/\p{M}/gu, ''), none)).toBe(true)
  expect(shown(first, `${first.name} zzz`, none)).toBe(false)
  expect(shown(first, '  ', none)).toBe(true)
})

it('keeps only pupils with doubts, or at a chosen level, when those filters are on', () => {
  expect(shown(second, '', { doubts: true, levels: [] })).toBe(second.doubts.length > 0)
  expect(shown({ ...second, archived: true }, '', { doubts: true, levels: [] })).toBe(false)
  expect(shown(first, '', { doubts: false, levels: [levelOf(first)] })).toBe(true)
  expect(shown(first, '', { doubts: false, levels: [(levelOf(first) % 4) + 1] })).toBe(false)
})
