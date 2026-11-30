import type { AchievementId } from '../../lib/achievements'
import { GLYPHS } from './glyphs'

/** 0 is not earned yet; 1 to 3 are the tiers, shown by the number of rings on the rim. */
export type Tier = 0 | 1 | 2 | 3

/** A seal is drawn in a square of this many units; its glyph sits in the middle 24. */
export const SEAL = 48
/** The radius of each ring, outermost first. A seal of tier n has the first n. */
export const RINGS = [21, 17.5, 14]
const GLYPH_SCALE = 0.86
const GLYPH_AT = (SEAL - 24 * GLYPH_SCALE) / 2

/** The SVG transform that puts a 24-grid glyph in the middle of a seal. */
export const GLYPH_TRANSFORM = `translate(${GLYPH_AT} ${GLYPH_AT}) scale(${GLYPH_SCALE})`

/** Strokes a seal's rings and glyph on a canvas, in the seal's own units, with whatever stroke style is set. */
function strokeSeal(context: CanvasRenderingContext2D, id: AchievementId, tier: Tier) {
  for (const radius of RINGS.slice(0, tier)) {
    context.beginPath()
    context.arc(SEAL / 2, SEAL / 2, radius, 0, 7)
    context.stroke()
  }
  context.save()
  context.translate(GLYPH_AT, GLYPH_AT)
  context.scale(GLYPH_SCALE, GLYPH_SCALE)
  context.stroke(new Path2D(GLYPHS[id]))
  context.restore()
}

/** Draws a seal as lines of one colour, `size` pixels wide with its top left corner at `x`, `y`. */
export function drawSeal(context: CanvasRenderingContext2D, id: AchievementId, tier: Tier, x: number, y: number, size: number, color: string) {
  context.save()
  context.translate(x, y)
  context.scale(size / SEAL, size / SEAL)
  context.lineCap = context.lineJoin = 'round'
  context.lineWidth = 2
  context.strokeStyle = color
  strokeSeal(context, id, tier)
  context.restore()
}

/** How many seals a cover shows. The rest stay in the achievements panel. */
export const COVER_SEALS = 3

/**
 * Where the seals sit on a cover, as fractions of its width and height: one centred row under the
 * face, clear of the groove on the spine side. Sizes and gaps are fractions of the width.
 */
export function coverSlots(count: number) {
  const size = 0.219
  const gap = 0.031
  const shown = Math.min(count, COVER_SEALS)
  const left = 0.56 - (shown * size + (shown - 1) * gap) / 2
  return Array.from({ length: shown }, (_, i) => ({ x: left + i * (size + gap), y: 0.856, size }))
}
