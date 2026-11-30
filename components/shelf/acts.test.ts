import { expect, it } from 'vitest'
import { type Act, pickAct } from './acts'

const pupils = [
  { id: 'a', doubts: 0 },
  { id: 'b', doubts: 2 },
  { id: 'c', doubts: 0 },
]
const every = (busy: Record<string, Act>) => Array.from({ length: 100 }, (_, i) => pickAct(pupils, busy, () => i / 100))

it('never gives a pupil an act another one is doing, nor a second act', () => {
  for (const pick of every({ a: 'whistling' })) {
    expect(pick?.id).not.toBe('a')
    expect(pick?.act).not.toBe('whistling')
  }
})

it('lets only a pupil with an open doubt wonder', () => {
  for (const pick of every({})) if (pick?.act === 'wondering') expect(pick.id).toBe('b')
  expect(every({}).some((pick) => pick?.act === 'wondering')).toBe(true)
})

it('picks nobody when every act is taken or every pupil is busy', () => {
  expect(pickAct(pupils, { a: 'whistling', b: 'wondering', c: 'sleepy' }, () => 0)).toBeNull()
  expect(pickAct([{ id: 'a', doubts: 0 }], { a: 'sleepy' }, () => 0)).toBeNull()
  expect(pickAct([], {}, () => 0)).toBeNull()
})
