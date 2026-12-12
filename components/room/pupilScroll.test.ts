import { expect, it } from 'vitest'
import { pupilHeight } from './pupilScroll'

it('sizes the pupil to the viewport and the space above the greeting', () => {
  expect(pupilHeight(800, 600)).toBe(352)
  expect(pupilHeight(1200, 600)).toBe(380)
  expect(pupilHeight(400, 300)).toBe(220)
  expect(pupilHeight(800, 164)).toBe(164)
  expect(pupilHeight(400, -20)).toBe(96)
})
