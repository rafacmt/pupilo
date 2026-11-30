import type { AchievementId } from '../../lib/achievements'
import { GLYPHS } from '../achievements/glyphs'
import { coverSlots, GLYPH_TRANSFORM, RINGS, SEAL, type Tier } from '../achievements/seal'
import { LIVE } from '../stationery/figures'
import { type Face, SECTIONS, type Sections, tabLength } from './reactions'

/** An earned achievement pressed into a cover. */
export type Seal = { id: AchievementId; tier: Tier }

const COVER = { width: 42, height: 58 }
const EYES = [11, 25] as const
const EYE_Y = 24
const MOUTH = [18, 33.5] as const
const UNIT = 3 / 23
const INK = 'var(--stationery-deep)'
const shade = (n: number) => `color-mix(in oklch, var(--pupil) ${100 - n}%, ${INK})`

function eye(x: number, face: Face, open: number, scale: number) {
  const rx = face.width * UNIT * 0.5 * scale
  const ry = face.height * UNIT * 0.5 * 1.1 * scale
  if (open < 0.14) return `<path d="M${x - rx} ${EYE_Y + ry * 0.4}h${rx * 2}" style="fill:none;stroke:${INK};stroke-width:1.2;stroke-linecap:round"/>`
  const cy = EYE_Y + ry * (1 - open)
  const glint =
    face.glint > 0.5
      ? `<circle cx="${x + rx * 0.33 + face.glintX * UNIT * 0.4}" cy="${cy - ry * open * 0.37 + face.glintY * UNIT * 0.4}" r="${scale}" style="fill:var(--stationery-card)"/>`
      : ''
  return `<ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${ry * open}" style="fill:${INK}"/>${glint}`
}

function mouth(face: Face) {
  const half = face.mouthWidth * 0.125
  const x = MOUTH[0] + face.mouthX * UNIT * 0.6
  const [y, depth] = [MOUTH[1], face.smile * 5.2]
  const line = `M${x - half} ${y}Q${x} ${y + depth} ${x + half} ${y}`
  if (face.mouthOpen < 0.05) return `<path d="${line}" style="fill:none;stroke:${INK};stroke-width:1.3;stroke-linecap:round"/>`
  if (Math.abs(face.smile) < 0.1) return `<ellipse cx="${x}" cy="${y + 0.6}" rx="${half}" ry="${0.6 + face.mouthOpen * 1.3}" style="fill:${INK}"/>`
  const open = `M${x - half} ${y}Q${x} ${y + depth * 0.3} ${x + half} ${y}Q${x} ${y + depth + face.mouthOpen * 4} ${x - half} ${y}Z`
  return `<path d="${open}" style="fill:${INK};stroke:${INK};stroke-width:1;stroke-linejoin:round"/>`
}

/** The face in the front cover's units. `lid` closes both eyes, 0 open to 1 shut, on top of the expression's own lids. */
export function faceMarkup(face: Face, lid = 0) {
  const open = (extra: number) => Math.max(0, 1 - Math.max(lid, face.lid + extra))
  const cheeks = face.cheek
    ? EYES.map((x) => `<ellipse cx="${x - 3}" cy="${EYE_Y + 6.4}" rx="2.6" ry="1.4" style="fill:${shade(18)};opacity:${face.cheek}"/>`).join('')
    : ''
  return cheeks + eye(EYES[0], face, open(0), 1) + eye(EYES[1], face, open(face.rightLid), face.rightScale) + mouth(face)
}

/** The first seals pressed into the cover under the face: a floor and the rings and glyph, all shades of the cover colour. */
export function sealsMarkup(seals: Seal[]) {
  return coverSlots(seals.length)
    .map((slot, i) => {
      const size = slot.size * COVER.width
      const at = `translate(${slot.x * COVER.width} ${slot.y * COVER.height - size / 2}) scale(${size / SEAL})`
      const rings = RINGS.slice(0, seals[i].tier)
        .map((r) => `<circle cx="${SEAL / 2}" cy="${SEAL / 2}" r="${r}"/>`)
        .join('')
      const lines = `${rings}<path transform="${GLYPH_TRANSFORM}" d="${GLYPHS[seals[i].id]}"/>`
      return `<g transform="${at}"><circle cx="${SEAL / 2}" cy="${SEAL / 2}" r="24" style="fill:${shade(7)}"/><g style="fill:none;stroke:${shade(22)};stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round">${lines}</g></g>`
    })
    .join('')
}

/** The tabs of the sections that hold something, as the 3D pupil showed them. */
export const tabsMarkup = (sections: Sections) => SECTIONS.map((s, i) => (tabLength(s.key, sections) > 0.02 ? LIVE.tabs[i] : '')).join('')

/** The notebook's markup in a 128 by 172 box: back, tabs, front cover, then the seals and the face pressed on the cover. */
export function pupilMarkup(sections: Sections, seals: Seal[], face: Face | null, lid = 0) {
  return `${LIVE.back}${tabsMarkup(sections)}${LIVE.front}<g transform="${LIVE.plane}">${sealsMarkup(seals)}${face ? faceMarkup(face, lid) : ''}</g>`
}
