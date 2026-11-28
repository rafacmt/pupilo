import { expect, it } from 'vitest'
import type { Fact } from '../../lib/core/notebook'
import { layoutOf } from './layout'

const facts = (count: number): Fact[] => Array.from({ length: count }, (_, i) => ({ n: i + 1, text: `fato ${i + 1}` }))
const mapOf = (list: Fact[], open: string[] = []) => ({ facts: list, edges: [], open })
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

it('keeps every other entry in place when a fact is added or removed', () => {
  const before = layoutOf(mapOf(facts(12))).nodes
  const added = layoutOf(mapOf(facts(13))).nodes
  const removed = layoutOf(mapOf(facts(12).filter((f) => f.n !== 5))).nodes
  expect(added.slice(0, 12)).toEqual(before)
  expect(removed).toEqual(before.filter((p) => p.n !== 5))
})

it('sizes the spiral by the highest number, in five steps up to a full notebook', () => {
  expect(layoutOf(mapOf(facts(3))).capacity).toBe(8)
  expect(layoutOf(mapOf(facts(9))).capacity).toBe(14)
  expect(layoutOf(mapOf(facts(30))).capacity).toBe(30)
  expect(layoutOf(mapOf(facts(31))).capacity).toBe(40)
})

it('leaves room for a node between any two entries of a full notebook', () => {
  const { nodes } = layoutOf(mapOf(facts(40)))
  const nearest = Math.min(...nodes.flatMap((a, i) => nodes.slice(i + 1).map((b) => distance(a, b))))
  expect(nearest).toBeGreaterThan(0.17)
})

it('tells what the pupil already knew, what was taught and what it guessed', () => {
  const { nodes } = layoutOf(
    mapOf([
      { n: 1, text: 'a', prior: true },
      { n: 2, text: 'b' },
      { n: 3, text: 'c', from: [1, 2] },
    ]),
  )
  expect(nodes.map((p) => p.kind)).toEqual(['prior', 'taught', 'guess'])
})

it('puts open questions on the rim, outside every fact and apart from each other', () => {
  const { nodes, open } = layoutOf(mapOf(facts(40), ['a?', 'b?', 'c?', 'd?', 'e?', 'f?']))
  const origin = { x: 0, y: 0 }
  expect(Math.max(...nodes.map((p) => distance(p, origin)))).toBeLessThan(Math.min(...open.map((p) => distance(p, origin))) - 0.17)
  expect(Math.max(...open.map((p) => distance(p, origin)))).toBeLessThanOrEqual(1)
  expect(Math.min(...open.flatMap((a, i) => open.slice(i + 1).map((b) => distance(a, b))))).toBeGreaterThan(0.5)
})
