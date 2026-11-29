import { expect, it } from 'vitest'
import { ACHIEVEMENTS } from '../../lib/achievements'
import { GLYPHS } from './glyphs'
import { COVER_SEALS, coverSlots } from './seal'

// The cover in the scene: the groove ends at 76 of 512 across, and the widest mouth ends at 0.74 of the height.
const GROOVE = 76 / 512
const FACE_BOTTOM = 0.74

it('has one stroke-only glyph for every achievement', () => {
  expect(Object.keys(GLYPHS).sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort())
  for (const path of Object.values(GLYPHS)) expect(path).toMatch(/^M[\d\s.,MmLlHhVvAaCcZz-]+$/)
})

it('never shows more seals on a cover than it has room for', () => {
  expect(coverSlots(0)).toEqual([])
  expect(coverSlots(1)).toHaveLength(1)
  expect(coverSlots(18)).toHaveLength(COVER_SEALS)
})

it('keeps every seal on the cover, under the face, clear of the groove, and apart from the next', () => {
  const aspect = 512 / 720
  for (let count = 1; count <= COVER_SEALS; count++) {
    const slots = coverSlots(count)
    slots.forEach((slot, i) => {
      expect(slot.x).toBeGreaterThan(GROOVE)
      expect(slot.x + slot.size).toBeLessThan(0.97)
      expect(slot.y - (slot.size * aspect) / 2).toBeGreaterThan(FACE_BOTTOM)
      expect(slot.y + (slot.size * aspect) / 2).toBeLessThan(0.97)
      if (i) expect(slot.x - (slots[i - 1].x + slots[i - 1].size)).toBeGreaterThan(0.02)
    })
  }
})
