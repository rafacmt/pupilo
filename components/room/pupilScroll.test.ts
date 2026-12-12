import { expect, it } from 'vitest'
import { pupilHeight, pupilPosition } from './pupilScroll'

it('sizes the pupil to the viewport and the space above the greeting', () => {
  expect(pupilHeight(800, 600)).toBe(352)
  expect(pupilHeight(1200, 600)).toBe(380)
  expect(pupilHeight(400, 300)).toBe(220)
  expect(pupilHeight(800, 164)).toBe(164)
  expect(pupilHeight(400, -20)).toBe(96)
})

it('grows back to full size as the reader returns to the greeting', () => {
  const at = (scroll: number, docked = false) => pupilPosition(scroll, 24, 200, docked, false)
  expect(at(139).dock).toBe(true)
  expect(at(130, true).dock).toBe(true)
  expect(at(126, true).dock).toBe(false)
  expect(at(118)).toEqual({ dock: false, lift: 18, scale: 0.5 })
  expect(at(0)).toEqual({ dock: false, lift: 0, scale: 1 })
  expect(at(-10).lift).toBe(-10)
})

it('skips shrinking under reduced motion', () => {
  expect(pupilPosition(19, 24, 200, false, true)).toEqual({ dock: true, scale: 1, lift: 0 })
  expect(pupilPosition(0, 24, 200, true, true).dock).toBe(false)
})
