import { describe, expect, it } from 'vitest'
import {
  afterFailures,
  arrival,
  blink,
  bounce,
  chatter,
  EXPRESSIONS,
  eased,
  easeFace,
  hop,
  NEUTRAL,
  pageThickness,
  pokedFace,
  REACTIONS,
  tabLength,
  towards,
} from './reactions'

const empty = { facts: 0, guesses: 0, doubts: 0, exam: null }

describe('tabLength', () => {
  it('hides a tab with no content', () => expect(tabLength('facts', empty)).toBeLessThan(0.01))
  it('shows the exam tab once an exam was taken, even at zero', () => {
    expect(tabLength('exam', empty)).toBeLessThan(0.01)
    expect(tabLength('exam', { ...empty, exam: 0 })).toBeCloseTo(0.42)
  })
  it('reaches full length at the section limit and stops there', () => {
    expect(tabLength('facts', { ...empty, facts: 40 })).toBe(1)
    expect(tabLength('facts', { ...empty, facts: 80 })).toBe(1)
  })
})

it('grows the page block with facts and guesses, up to 50', () => {
  expect(pageThickness(empty)).toBeCloseTo(0.12)
  expect(pageThickness({ ...empty, facts: 40, guesses: 10 })).toBeCloseTo(0.48)
  expect(pageThickness({ ...empty, facts: 90 })).toBeCloseTo(0.48)
})

it('every event reacts with a known expression', () => {
  for (const reaction of Object.values(REACTIONS)) expect(EXPRESSIONS).toHaveProperty(reaction.expression)
})

it('is annoyed by a poke and angry after several quick ones', () => {
  expect(pokedFace([1000], 1000)).toBe('annoyed')
  expect(pokedFace([0, 300, 600, 900], 900)).toBe('angry')
  expect(pokedFace([0, 300, 600, 3000], 3000)).toBe('annoyed')
})

it('arrives from below, turned away, and ends exactly in place', () => {
  expect(arrival(0).rise).toBeCloseTo(-1.8)
  expect(arrival(0).turn).toBeCloseTo(-2 * Math.PI)
  for (const p of [1, 2]) {
    expect(arrival(p).rise).toBeCloseTo(0)
    expect(arrival(p).turn).toBeCloseTo(0)
  }
  expect(Math.max(...[0.6, 0.7, 0.8, 0.9].map((p) => arrival(p).rise))).toBeGreaterThan(0)
})

it('eases the face toward an expression, or jumps at rate 1', () => {
  const shown = { ...NEUTRAL }
  easeFace(shown, 'proud', 0.5)
  expect(shown.mouthWidth).toBe(21)
  easeFace(shown, 'proud', 1)
  expect(shown.mouthWidth).toBe(18)
})

it('covers the same distance in two frames at 120 Hz as in one at 60 Hz', () => {
  expect(eased(0.22, 1)).toBeCloseTo(0.22)
  const half = eased(0.22, 0.5)
  expect(half + (1 - half) * half).toBeCloseTo(0.22)
})

it('hops from a crouch, through a symmetric arc, to a deeper squash on landing, and ends at rest', () => {
  const at = (from: number, to: number) => Array.from({ length: 50 }, (_, i) => hop(from + ((to - from) * i) / 50))
  const crouch = at(0, 0.18)
  const air = at(0.18, 0.7)
  const landing = at(0.7, 1)
  expect(crouch.every((h) => h.lift === 0 && h.stretch <= 0)).toBe(true)
  expect(Math.max(...air.map((h) => h.lift))).toBeCloseTo(1, 2)
  expect(hop(0.3).lift).toBeCloseTo(hop(0.58).lift)
  expect(hop(0.44).stretch).toBeCloseTo(0)
  expect(air.every((h) => h.stretch >= 0)).toBe(true)
  expect(landing.every((h) => h.lift === 0)).toBe(true)
  expect(Math.min(...landing.map((h) => h.stretch))).toBeLessThan(Math.min(...crouch.map((h) => h.stretch)))
  expect(Math.min(...landing.map((h) => h.stretch))).toBeGreaterThanOrEqual(-1)
  for (const p of [0, 1, 2]) {
    expect(hop(p).lift).toBeCloseTo(0)
    expect(hop(p).stretch).toBeCloseTo(0)
  }
})

it('blinks shut in the first third and takes the rest to open', () => {
  expect(blink(0)).toBe(1)
  expect(blink(1 / 3)).toBeCloseTo(0)
  expect(blink(1)).toBe(1)
  expect(blink(1 / 6)).toBeGreaterThan(0.5)
  expect(blink(0.5)).toBeGreaterThan(0.4)
  expect(blink(0.5)).toBeLessThan(1)
})

it('looks toward a point around the pupil, flattened at the edges', () => {
  const box = { left: 100, top: 100, width: 200, height: 200 }
  expect(towards(box, 200, 180)).toEqual({ x: 0, y: 0 })
  const far = towards(box, 5000, -5000)
  expect(far?.x).toBeGreaterThan(0.99)
  expect(far?.x).toBeLessThanOrEqual(1)
  expect(far?.y).toBeLessThan(-0.99)
  expect(towards(box, 200, 220, 2.5)?.y).toBeGreaterThan(towards(box, 200, 220)?.y ?? 1)
  expect(towards({ ...box, width: 0 }, 200, 180)).toBeNull()
})

it('flaps the talking mouth between shut and open, never past either', () => {
  const flaps = Array.from({ length: 400 }, (_, i) => chatter(i / 60))
  expect(Math.min(...flaps)).toBeGreaterThanOrEqual(0)
  expect(Math.min(...flaps)).toBeLessThan(0.05)
  expect(Math.max(...flaps)).toBeLessThanOrEqual(1)
  expect(Math.max(...flaps)).toBeGreaterThan(0.9)
})

it('shows frustration at a second failure in a row, until something else ends a request', () => {
  expect(afterFailures('request.failed', 0)).toEqual(['request.failed', 1])
  expect(afterFailures('turn.waiting', 1)).toEqual(['turn.waiting', 1])
  expect(afterFailures('request.failed', 1)).toEqual(['request.failed.again', 2])
  expect(afterFailures('fact.added', 2)).toEqual(['fact.added', 0])
})

it('bounces a shaped eye in from nothing, past full size and back', () => {
  expect(bounce(0)).toBeCloseTo(0)
  expect(bounce(1)).toBe(1)
  const sizes = [0.1, 0.2, 0.3, 0.4, 0.5].map(bounce)
  expect(Math.max(...sizes)).toBeGreaterThan(1.1)
  expect(Math.min(...sizes.slice(2))).toBeLessThan(1)
})
