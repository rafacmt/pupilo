import type { AchievementId } from '../../lib/achievements'
import { GLYPHS } from '../achievements/glyphs'
import { coverSlots, GLYPH_TRANSFORM, RINGS, SEAL, type Tier } from '../achievements/seal'
import { LIVE } from '../stationery/figures'
import { type Face, NEUTRAL, SECTIONS, type Sections, tabLength } from './reactions'

/** An earned achievement pressed into a cover. */
export type Seal = { id: AchievementId; tier: Tier }

/** Where the pupil looks, in -1..1, how far its voice has the mouth open, from 0 to 1, and the time in seconds, which moves the shaped eyes, the search, the note and the breath. */
export type Motion = { look: { x: number; y: number }; talk: number; t: number; wink?: { side: -1 | 1; shut: number } }
export const STILL: Motion = { look: { x: 0, y: 0 }, talk: 0, t: 0 }

const COVER = { width: 42, height: 58 }
/** The two eyes' centres on the front cover, in its units: left, then right. The face is centred on the cover between the spine band and the elastic, 6.7 to 34.5. */
export const EYES = [13.6, 27.6] as const
export const EYE_Y = 24
const MOUTH = [20.6, 33.5] as const
const UNIT = 3 / 23
/** One px of the 3D pupil's 512 px face in cover units: its eyes sat 228 px apart, the drawn ones 14 units. */
const PX = 14 / 228
/** The drawn mouth is about twice the 3D one, so its px take this scale. */
const MOUTH_PX = 0.125
/** How much of the eyes' travel toward the pointer the mouth makes. */
const MOUTH_FOLLOW = 0.4
const INK = 'var(--stationery-deep)'
const LIGHT = 'var(--stationery-card)'
const shade = (n: number) => `color-mix(in oklch, var(--pupil) ${100 - n}%, ${INK})`
const clear = (color: string, n: number) => `color-mix(in oklch, ${color} ${n}%, transparent)`
const f = (n: number) => +n.toFixed(2)

/** How far toward the middle a shaped eye sits from the plain eye's place, and its size, in px. */
const SHAPES = { heart: { inward: 20, size: 77.7 }, star: { inward: 5.5, size: 58 }, swirl: { inward: 0, size: 58 } }
const STAR =
  'M-4.6 -61.2C-2.8 -65.1 2.8 -65.1 4.5 -61.2L18.5 -30.6C19.2 -29 20.8 -27.9 22.5 -27.7L55.9 -23.9C60.2 -23.4 61.9 -18.1 58.8 -15.2L33.9 7.5C32.6 8.7 32 10.5 32.4 12.2L39.1 45.2C40 49.4 35.5 52.7 31.8 50.6L2.5 34C0.9 33.1 -0.9 33.1 -2.5 34L-31.8 50.6C-35.5 52.7 -40 49.4 -39.1 45.2L-32.4 12.2C-32 10.5 -32.6 8.7 -33.9 7.5L-58.7 -15.2C-61.9 -18.1 -60.2 -23.4 -55.9 -23.9L-22.5 -27.7C-20.7 -27.9 -19.2 -29 -18.5 -30.6L-4.6 -61.2Z'

/** The eye as a polygon: an ellipse whose top is cut by the tilted lid. */
/** Keeps the part of a closed outline on one side of a line through `at`: the side `normal` points to. */
function clip(ring: number[][], at: number[], normal: number[]) {
  const side = (p: number[]) => (p[0] - at[0]) * normal[0] + (p[1] - at[1]) * normal[1]
  const kept: number[][] = []
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]
    const [dp, dq] = [side(p), side(q)]
    if (dp >= 0) kept.push(p)
    if (dp >= 0 !== dq >= 0) {
      const k = dp / (dp - dq)
      kept.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k])
    }
  })
  return kept
}

/** An oval with its top cut by a lid through (cx, topY) tilted by `angle`, and its bottom cut by a level lid at lowY. */
function lidded(cx: number, cy: number, rx: number, ry: number, steps: number, angle: number, topY: number, lowY: number) {
  const ring = Array.from({ length: steps }, (_, i) => [cx + rx * Math.cos((i / steps) * Math.PI * 2), cy + ry * Math.sin((i / steps) * Math.PI * 2)])
  const kept = clip(clip(ring, [cx, topY], [-Math.sin(angle), Math.cos(angle)]), [cx, lowY], [0, -1])
  return kept.length > 2 ? `M${kept.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z` : ''
}

function eye(x: number, side: -1 | 1, face: Face, open: number, low: number, scale: number, gaze: { x: number; y: number }) {
  const rx = face.width * UNIT * 0.5 * scale
  const ry = face.height * UNIT * 0.5 * 1.1 * scale
  const cx = x + gaze.x
  const base = EYE_Y + gaze.y
  if (face.closed > 0.5) {
    // A shut eye: one line as wide as the eye, bowed up or down by `closedCurve`.
    const w = rx * 1.15
    const bow = -face.closedCurve * ry * 1.1
    return `<path d="M${f(cx - w)} ${f(base)}Q${f(cx)} ${f(base + bow)} ${f(cx + w)} ${f(base)}" style="fill:none;stroke:${INK};stroke-width:1.2;stroke-linecap:round"/>`
  }
  const closed = Math.max(face.happy, face.asleep)
  const arcs = [
    [face.asleep, -1],
    [face.happy, 1],
  ]
    .filter(([alpha]) => alpha > 0.01)
    .map(([alpha, up]) => {
      const r = face.width * 0.9 * PX * scale
      const cy = base + (up > 0 ? 0.89 : -0.55) * r
      const from = Math.PI * (up > 0 ? 1.2 : 0.2)
      const at = (a: number) => `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`
      return `<path d="M${at(from)}A${f(r)} ${f(r)} 0 0 1 ${at(from + Math.PI * 0.6)}" style="fill:none;stroke:${INK};stroke-width:1.2;stroke-linecap:round;opacity:${f(alpha)}"/>`
    })
    .join('')
  // The eye is always the full vertical oval. The top lid hides its top part (1 - open of its height), straight or tilted,
  // and the bottom lid its bottom part (`low`). What the lids leave is drawn; the glint is cut by the same lids, never hidden.
  const tilt = face.lidTilt * -side
  const topY = base - ry + 2 * ry * (1 - open)
  const lowY = base + ry - 2 * ry * low
  if (lowY - topY < 0.28 * ry)
    return closed > 0.5
      ? arcs
      : `${arcs}<path d="M${f(cx - rx)} ${f(low > 0.01 ? (topY + lowY) / 2 : base + ry * 0.4)}h${f(rx * 2)}" style="fill:none;stroke:${INK};stroke-width:1.2;stroke-linecap:round"/>`
  const ball =
    open > 0.995 && low < 0.005 && Math.abs(tilt) < 0.01
      ? `<ellipse cx="${f(cx)}" cy="${f(base)}" rx="${f(rx)}" ry="${f(ry)}" style="fill:${INK}"/>`
      : `<path d="${lidded(cx, base, rx, ry, 36, tilt, topY, lowY)}" style="fill:${INK}"/>`
  const glint =
    face.glint > 0.5
      ? `<path d="${lidded(cx + rx * 0.33 + face.glintX * UNIT * 0.4, base - ry * 0.37 + face.glintY * UNIT * 0.4, scale, scale, 16, tilt, topY, lowY)}" style="fill:${LIGHT}"/>`
      : ''
  return arcs + ball + glint
}

/** How much bigger than the plain eye each shaped eye is drawn, so hearts and stars read at a glance. */
const GROW = { heart: 1.45, star: 1.45, swirl: 1 }

/** A heart, a star or a swirl in place of an eye, drawn in px around the eye's place. Hearts and stars are in colour and stand off the cover on a shadow in its own shade. */
function shaped(kind: keyof typeof SHAPES, size: number, x: number, side: -1 | 1, gaze: { x: number; y: number }, t: number) {
  if (size < 0.02) return ''
  const at = `translate(${f(x - side * SHAPES[kind].inward * PX + gaze.x)} ${f(EYE_Y + gaze.y)}) scale(${f(PX * GROW[kind])})`
  const r = SHAPES[kind].size * size
  if (kind === 'swirl') {
    const turns = Math.PI * 5
    const points = Array.from({ length: Math.ceil(turns / 0.15) }, (_, i) => i * 0.15).map(
      (a) => `${f(Math.cos(a) * r * (a / turns))} ${f(Math.sin(a) * r * (a / turns) * side)}`,
    )
    return `<g transform="${at} rotate(${f((-t * 6 * side * 180) / Math.PI)})"><path d="M${points.join('L')}" style="fill:none;stroke:${INK};stroke-width:10;stroke-linecap:round;stroke-linejoin:round"/></g>`
  }
  const [fill, path, shine, motion] =
    kind === 'heart'
      ? [
          'var(--pupil-red)',
          `M0 ${f(r * 0.85)}C${f(-r * 1.35)} ${f(-r * 0.05)} ${f(-r * 0.65)} ${f(-r * 1.15)} 0 ${f(-r * 0.42)}C${f(r * 0.65)} ${f(-r * 1.15)} ${f(r * 1.35)} ${f(-r * 0.05)} 0 ${f(r * 0.85)}Z`,
          `M${f(-0.525 * r)} ${f(-0.482 * r)}C${f(-0.64 * r)} ${f(-0.344 * r)} ${f(-0.663 * r)} ${f(-0.161 * r)} ${f(-0.594 * r)} ${f(0.08 * r)}`,
          `scale(${f(1 + 0.12 * Math.max(0, Math.sin(t * 9)))})`,
        ]
      : [
          'var(--pupil-yellow)',
          STAR,
          'M-27 32.7L-19.9 6.5L-41.4 -7.6',
          `rotate(${f((Math.sin(t * 2) * 0.35 * side * 180) / Math.PI)}) scale(${f(size * (1 + 0.1 * Math.sin(t * 7)))})`,
        ]
  const body = (style: string, d = path) => `<path d="${d}" style="${style};stroke-linejoin:round;stroke-linecap:round"/>`
  return `<g transform="${at} ${motion}">${body(`fill:${shade(30)};stroke:${shade(30)};stroke-width:8;opacity:0.55`, path).replace('<path ', '<path transform="translate(0 7)" ')}${body(`fill:${fill};stroke:color-mix(in oklch, ${fill} 78%, ${INK});stroke-width:6`)}${body(`fill:none;stroke:${clear(LIGHT, 40)};stroke-width:9`, shine)}</g>`
}

/**
 * One fang, white with its far half a shade darker, hanging from (x, y) and turned by `angle` degrees: a sharp point
 * `size` times the usual length and `width` times the usual width. Its base is on the line the mouth draws there.
 */
function fangMarkup(x: number, y: number, angle: number, size: number, width = Math.min(1, size)) {
  const [w, h] = [9 * MOUTH_PX * width, 22 * MOUTH_PX * size]
  const half = (color: string, from: number, to: number) =>
    `<path d="M${f(from)} 0L${f(to)} 0L${f(MOUTH_PX)} ${f(h)}Z" style="fill:${color};stroke:${color};stroke-width:0.5;stroke-linejoin:round"/>`
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)})">${half(LIGHT, -w, w)}${half(`color-mix(in oklch, ${LIGHT} 84%, ${INK})`, MOUTH_PX, w)}</g>`
}

/** A vampire fang's size, as a share of the usual: the same on every mouth, never scaled with it. */
const FANG = 0.8

function mouth(face: Face, gaze: { x: number; y: number }, motion: Motion, teeth: boolean) {
  const half = face.mouthWidth * MOUTH_PX
  const x = MOUTH[0] + face.mouthX * UNIT * 0.6 + gaze.x
  const y = MOUTH[1] + face.mouthY * PX + gaze.y
  const flap = motion.talk
  const parts: string[] = []
  if (face.asleep > 0.01) {
    const breath = 0.5 + 0.5 * Math.sin((motion.t * Math.PI * 2) / 3)
    parts.push(`<circle cx="${f(x)}" cy="${f(y + 8 * PX)}" r="${f((16 + 10 * breath) * MOUTH_PX * 0.5)}" style="fill:${INK};opacity:${f(face.asleep)}"/>`)
  }
  if (face.round > 0.01) {
    const pucker = face.note > 0.5 ? Math.max(0, Math.sin((motion.t * Math.PI * 2) / 0.8)) : 0
    parts.push(
      `<circle cx="${f(x)}" cy="${f(y + 5.65 * PX)}" r="${f((17 + 3 * pucker) * (1 + 0.3 * flap) * MOUTH_PX * 0.6)}" style="fill:${INK};opacity:${f(face.round)}"/>`,
    )
  }
  // No fangs asleep, nor with the tongue out: they would cover it.
  const fangs = teeth && face.asleep < 0.5 && face.tongue < 0.5
  if (face.grin > 0.01) {
    // A D-shaped open smile: a nearly straight top edge with the white teeth under it, a deep curve below.
    const open = (2.8 + face.laugh * 1.3 * (0.5 + 0.5 * Math.sin(motion.t * 16))) * (1 + flap * 0.25)
    const w = half * 1.05
    const edge = `M${f(x - w)} ${f(y)}Q${f(x)} ${f(y + 0.5)} ${f(x + w)} ${f(y)}`
    const shape = `${edge}Q${f(x)} ${f(y + open * 2)} ${f(x - w)} ${f(y)}Z`
    // The row of teeth, its two canines pointing down from it near each end: short ones, long ones with vampire teeth.
    const spike = fangs ? 1.7 : 0.8
    const teeth =
      `M${f(x - w * 0.82)} ${f(y + 0.12)}Q${f(x)} ${f(y + 0.6)} ${f(x + w * 0.82)} ${f(y + 0.12)}` +
      `L${f(x + w * 0.72)} ${f(y + 1.1)}L${f(x + w * 0.62)} ${f(y + 1.2 + spike)}L${f(x + w * 0.52)} ${f(y + 1.3)}` +
      `Q${f(x)} ${f(y + 1.6)} ${f(x - w * 0.52)} ${f(y + 1.3)}` +
      `L${f(x - w * 0.62)} ${f(y + 1.2 + spike)}L${f(x - w * 0.72)} ${f(y + 1.1)}Z`
    parts.push(
      `<g style="opacity:${f(Math.min(1, face.grin))}"><path d="${shape}" style="fill:${INK};stroke:${INK};stroke-width:0.6;stroke-linejoin:round"/><path d="${teeth}" style="fill:${LIGHT};stroke:${LIGHT};stroke-width:0.25;stroke-linejoin:round"/></g>`,
    )
  }
  if (face.tongue > 0.01) {
    // The tongue tip pokes up from the outer corner of the mouth, over the lip.
    const cx = x + half * 0.8
    const tip = `M${f(cx - 1.45)} ${f(y + 0.35)}C${f(cx - 1.8)} ${f(y - 4.3)} ${f(cx + 1.8)} ${f(y - 4.3)} ${f(cx + 1.45)} ${f(y + 0.35)}Z`
    parts.push(
      `<g style="opacity:${f(Math.min(1, face.tongue))}"><path d="${tip}" style="fill:color-mix(in oklch, var(--pupil-red) 62%, ${LIGHT});stroke:${INK};stroke-width:0.5;stroke-linejoin:round"/><path d="M${f(cx)} ${f(y - 0.3)}V${f(y - 2.1)}" style="fill:none;stroke:color-mix(in oklch, var(--pupil-red) 80%, ${INK});stroke-width:0.35;stroke-linecap:round"/></g>`,
    )
  }
  const plain = 1 - Math.max(face.asleep, face.round, face.grin)
  if (plain > 0.01) {
    const depth = face.smile * 5.2
    const open = face.mouthOpen + flap * 0.6
    const line = `M${f(x - half)} ${f(y)}Q${f(x)} ${f(y + depth)} ${f(x + half)} ${f(y)}`
    let curve: string
    if (open < 0.05) curve = `<path d="${line}" style="fill:none;stroke:${INK};stroke-width:1.3;stroke-linecap:round"/>`
    else if (Math.abs(face.smile) < 0.1) curve = `<ellipse cx="${f(x)}" cy="${f(y + 0.6)}" rx="${f(half)}" ry="${f(0.6 + open * 1.3)}" style="fill:${INK}"/>`
    else
      curve = `<path d="M${f(x - half)} ${f(y)}Q${f(x)} ${f(y + depth * 0.3)} ${f(x + half)} ${f(y)}Q${f(x)} ${f(y + depth + open * 4)} ${f(x - half)} ${f(y)}Z" style="fill:${INK};stroke:${INK};stroke-width:1;stroke-linejoin:round"/>`
    // Each fang hangs right at a corner of the mouth, its outer edge on the mouth's end, at one size whatever the mouth's
    // width. It hangs from the mouth's top edge there and leans with that edge's slope, so the more the mouth curves the
    // more it leans. Under a closed mouth's line it sits a little below, so the line covers its top; in an open mouth it
    // hangs inside, from the top of the opening.
    const reach = 9 * MOUTH_PX * FANG
    const t0 = Math.min(0.45, reach / (2 * half))
    const lineOnly = open < 0.05
    const oval = !lineOnly && Math.abs(face.smile) < 0.1
    const top = (t: number) => {
      const fx = x - half + 2 * half * t
      if (lineOnly) return [fx, y + 2 * t * (1 - t) * depth + 0.35, Math.atan2(depth * (1 - 2 * t), half)]
      if (oval) {
        const ry = 0.6 + open * 1.3
        const u = Math.min(0.98, Math.abs(fx - x) / half)
        return [fx, y + 0.6 - ry * Math.sqrt(1 - u * u) + 0.15, Math.sign(fx - x) * Math.atan((ry * u) / (half * Math.sqrt(1 - u * u)))]
      }
      return [fx, y + 2 * t * (1 - t) * depth * 0.3 + 0.15, Math.atan2(depth * 0.3 * (1 - 2 * t), half)]
    }
    const hanging = fangs
      ? [t0, 1 - t0]
          .map((t) => {
            const [fx, fy, slope] = top(t)
            return fangMarkup(fx, fy, (Math.max(-0.6, Math.min(0.6, slope)) * 180) / Math.PI, FANG)
          })
          .join('')
      : ''
    parts.push(`<g style="opacity:${f(plain)}">${lineOnly ? hanging + curve : curve + hanging}</g>`)
  }
  return parts.join('')
}

/**
 * The brows, in the face's 512 px: one over each eye, each with its own height, bow (up or down), tilt (inner end down
 * reads cross, up reads worried) and length. They move with the eyes.
 */
function brows(face: Face, gaze: { x: number; y: number }) {
  if (face.brow < 0.02) return ''
  const p = (x: number, y: number) => `${f(MOUTH[0] + (x - 256) * PX + gaze.x)} ${f(EYE_Y + (y - 246) * PX + gaze.y)}`
  const one = (cx: number, side: -1 | 1, lift: number, arch: number, tilt: number, width: number) => {
    const base = 172 - lift * 26
    const half = 38 * width
    const [inner, outer] = [cx - side * half, cx + side * half]
    const [yi, yo] = [base + tilt * 12, base - tilt * 6]
    return `M${p(inner, yi)}Q${p(cx, (yi + yo) / 2 - arch * 30)} ${p(outer, yo)}`
  }
  const d =
    one(142 - face.eyeGap, -1, face.browL, face.browArchL, face.browTiltL, face.browWidthL) +
    one(370 + face.eyeGap, 1, face.browR, face.browArchR, face.browTiltR, face.browWidthR)
  return `<path d="${d}" style="fill:none;stroke:${INK};stroke-width:1.2;stroke-linecap:round;opacity:${f(Math.min(1, face.brow))}"/>`
}

/** The tear: a light blue drop with a glint, water on the cover rather than part of the face. */
function tear(face: Face, gaze: { x: number; y: number }) {
  if (face.tear < 0.05) return ''
  const r = 15 * face.tear
  const at = `translate(${f(EYES[0] - face.eyeGap * PX + 30 * PX + gaze.x)} ${f(EYE_Y + 74 * PX + gaze.y)}) scale(${f(PX)})`
  return `<g transform="${at}"><path d="M0 ${f(-r * 2.2)}Q${f(r * 1.1)} ${f(-r * 0.6)} ${f(r)} 0A${f(r)} ${f(r)} 0 0 1 ${f(-r)} 0Q${f(-r * 1.1)} ${f(-r * 0.6)} 0 ${f(-r * 2.2)}Z" style="fill:var(--section-facts)"/><circle cx="${f(-r * 0.35)}" cy="${f(-r * 0.1)}" r="${f(r * 0.22)}" style="fill:${LIGHT}"/></g>`
}

/** How many strips the flush is drawn in: a gradient without an SVG gradient, whose id would clash between pupils. */
const FLUSH_STRIPS = 24
/**
 * The cover flushed when angry: a deepened red laid over it, strongest at the top and fading down to nothing a
 * fifth of the way from the foot, over the whole front cover.
 */
function flush(amount: number) {
  if (amount < 0.01) return ''
  const height = COVER.height
  const step = height / FLUSH_STRIPS
  const strips = Array.from({ length: FLUSH_STRIPS }, (_, n) => {
    const z = height - (n + 0.5) * step
    const at = Math.max(0, Math.min(1, (z - 0.2 * height) / (0.8 * height))) ** 1.6
    return at < 0.01 ? '' : `<rect x="0" y="${f(n * step)}" width="${COVER.width}" height="${f(step + 0.05)}" style="opacity:${f(at)}"/>`
  }).join('')
  // A red of its own, a little deepened: mixed with the cover, a blue one turned it purple.
  return `<g style="fill:color-mix(in oklch, var(--pupil-red) 82%, ${INK});opacity:${f(Math.min(1, amount))}">${strips}</g>`
}

/** The face in the front cover's units. `lid` closes both eyes, 0 open to 1 shut, on top of the expression's own lids. */
export function faceMarkup(face: Face, lid = 0, worn: Worn = BARE, motion: Motion = STILL) {
  const open = (extra: number) => Math.max(0, 1 - Math.max(lid, face.lid + extra))
  const scan = face.scan * Math.sin(motion.t * 2.4)
  // The eyes travel with the pointer; the mouth follows them only part of the way, so the face turns rather than slides.
  // While it holds the calculator it keeps its eyes on it, not on the pointer.
  const free = 1 - Math.min(1, face.calculator)
  const look = { x: motion.look.x * 32 * PX * free, y: motion.look.y * 24 * PX * free }
  const gaze = { x: look.x + face.eyeX * PX, y: look.y + face.eyeY * PX }
  const speech = { x: look.x * MOUTH_FOLLOW + face.eyeX * PX, y: look.y * MOUTH_FOLLOW + face.eyeY * PX }
  const eyes = { x: gaze.x + scan * 12 * PX, y: gaze.y }
  const shape = Math.max(face.heart, face.star, face.swirl)
  const fit = worn.glasses ? 0.85 : 1
  // Blush right under each eye: closer under the low arc of a shut, happy eye than under a full open oval. It is nearly
  // opaque, so it stays red on a blue or a red cover instead of mixing with it.
  const cheekY = EYE_Y + gaze.y + 6.4 - 3.4 * Math.max(face.happy, face.asleep)
  const cheeks = face.cheek
    ? [EYES[0] - face.eyeGap * PX, EYES[1] + face.eyeGap * PX]
        .map(
          (x) =>
            `<ellipse cx="${f(x + eyes.x)}" cy="${f(cheekY)}" rx="2.6" ry="1.4" style="fill:color-mix(in oklch, var(--pupil-red) 68%, ${LIGHT});opacity:${f(Math.min(0.9, face.cheek * 1.5))}"/>`,
        )
        .join('')
    : ''
  const plain = (1 - shape) * fit
  // Where each eye sits, its place moved out (or in) by the gap between the eyes.
  const [leftX, rightX] = [EYES[0] - face.eyeGap * PX, EYES[1] + face.eyeGap * PX]
  const winked = (side: -1 | 1) => (motion.wink?.side === side ? motion.wink.shut : 0)
  const left = plain > 0.02 ? eye(leftX, -1, face, Math.min(open(face.lidL), 1 - winked(-1)), face.lowL, plain, eyes) : ''
  const right = plain > 0.02 && !worn.patch ? eye(rightX, 1, face, Math.min(open(face.lidR), 1 - winked(1)), face.lowR, face.rightScale * plain, eyes) : ''
  const shapes = (['heart', 'star', 'swirl'] as const)
    .flatMap((kind) => [shaped(kind, face[kind] * fit, leftX, -1, gaze, motion.t), worn.patch ? '' : shaped(kind, face[kind] * fit, rightX, 1, gaze, motion.t)])
    .join('')
  return (
    flush(face.flush) +
    cheeks +
    left +
    right +
    shapes +
    brows(face, gaze) +
    mouth(face, speech, motion, worn.teeth) +
    tear(face, gaze) +
    patch(worn.patch, look, rightX) +
    glasses(worn.glasses, look, [leftX, rightX])
  )
}

/** An item of the face, worn alone. */
export type Item = 'teeth' | 'patch' | NonNullable<Worn['glasses']>

/** One item of the face alone, in the cover's units, as the face draws it at rest: the fangs under the closed mouth, the patch, a pair of glasses. */
export function itemMarkup(item: Item) {
  const still = { x: 0, y: 0 }
  if (item === 'teeth') return mouth(NEUTRAL, still, STILL, true)
  if (item === 'patch') return patch(true, still, EYES[1])
  return glasses(item, still, EYES)
}

/** What the pupil wears, with the field names of the 3D pupil's items so the badges' choices map straight onto it. */
export type Worn = { glasses: 'reading' | 'sun' | 'heart' | 'cat' | 'juliet' | null; teeth: boolean; patch: boolean; hat: boolean }
export const BARE: Worn = { glasses: null, teeth: false, patch: false, hat: false }

const STEEL = `color-mix(in oklch, ${LIGHT} 62%, ${INK})`
const FRAMES: Record<NonNullable<Worn['glasses']>, { frame: string; lens: string; width: number }> = {
  reading: { frame: INK, lens: clear(LIGHT, 20), width: 15 },
  sun: { frame: INK, lens: clear(INK, 62), width: 16 },
  heart: { frame: 'var(--pupil-red)', lens: clear('var(--pupil-pink)', 45), width: 15 },
  cat: { frame: 'var(--pupil-purple)', lens: clear(LIGHT, 20), width: 15 },
  juliet: { frame: STEEL, lens: clear('var(--pupil-orange)', 60), width: 16 },
}

/** One lens of a pair in px around its eye, `side` saying which way is outward. */
function lens(kind: NonNullable<Worn['glasses']>, side: -1 | 1) {
  const s = side
  if (kind === 'reading') return 'M78 0A78 78 0 1 1 -78 0A78 78 0 1 1 78 0Z'
  if (kind === 'sun') return 'M-50 -62H50Q80 -62 80 -32V4Q80 66 18 66H-18Q-80 66 -80 4V-32Q-80 -62 -50 -62Z'
  if (kind === 'heart') return 'M0 70.6C-100.8 7.2 -50.4 -75.6 0 -24.5C50.4 -75.6 100.8 7.2 0 70.6Z'
  if (kind === 'cat')
    return `M${-s * 74} 4C${-s * 74} -52 ${-s * 20} -62 ${s * 26} -60Q${s * 70} -62 ${s * 92} -80C${s * 98} -10 ${s * 70} 62 ${s * 6} 64C${-s * 46} 66 ${-s * 74} 44 ${-s * 74} 4Z`
  return `M${-s * 66} -50Q${s * 20} -62 ${s * 84} -44Q${s * 92} 0 ${s * 70} 34Q${s * 20} 66 ${-s * 44} 50Q${-s * 70} 20 ${-s * 66} -50Z`
}

/**
 * How big each pair is drawn, as a share of its lens drawing, and how far each lens reaches toward the nose, in the
 * lens's px: what the bridge spans. Every pair is at least as big as the eye behind it.
 */
const FIT: Record<NonNullable<Worn['glasses']>, { scale: number; inner: number }> = {
  reading: { scale: 1.12, inner: 78 },
  sun: { scale: 1.15, inner: 80 },
  heart: { scale: 1.45, inner: 70 },
  cat: { scale: 1.2, inner: 74 },
  juliet: { scale: 1.4, inner: 66 },
}

/**
 * Glasses: a thick frame in one colour over a tinted lens with two slanted bands of light, and the frame's shadow on the
 * cover. They stand in front of the face: they follow the gaze a little further than the eyes do, their shadow falls
 * further down the cover and lags behind, and the light on the lenses slides the other way, as a reflection stays put
 * while what it is on moves. Every lens is see-through: the eyes show what the pupil feels.
 */
function glasses(kind: Worn['glasses'], look: { x: number; y: number }, eyes: readonly [number, number]) {
  if (!kind) return ''
  const { frame, lens: tint, width } = FRAMES[kind]
  const { scale, inner } = FIT[kind]
  const k = PX * scale
  const front = { x: look.x * 1.25, y: look.y * 1.25 }
  const at = (x: number, shift: { x: number; y: number }, dy = 0) => `translate(${f(x + shift.x)} ${f(EYE_Y + shift.y + dy)}) scale(${f(k)})`
  const sides = [
    [eyes[0], -1],
    [eyes[1], 1],
  ] as const
  // The light keeps its place: it slides against the lens, as far the other way as the glasses moved, clipped to the lens.
  const glare = { x: (-front.x * 0.8) / k, y: (-front.y * 0.8) / k }
  const shadow = sides
    .map(
      ([x, s]) =>
        `<path transform="${at(x + 0.35, { x: look.x * 0.8, y: look.y * 0.8 }, 1.1)}" d="${lens(kind, s)}" style="fill:none;stroke:${clear(INK, 16)};stroke-width:${width}"/>`,
    )
    .join('')
  const lenses = sides
    .map(([x, s]) => {
      const clip = `pupil-lens-${kind}-${s < 0 ? 'l' : 'r'}`
      return `<g transform="${at(x, front)}"><clipPath id="${clip}"><path d="${lens(kind, s)}"/></clipPath><path d="${lens(kind, s)}" style="fill:${tint}"/><g clip-path="url(#${clip})"><path transform="translate(${f(glare.x)} ${f(glare.y)})" d="M-40 34L6 -42M-8 40L22 -12" style="fill:none;stroke:${clear(LIGHT, 42)};stroke-width:14;stroke-linecap:round"/></g><path d="${lens(kind, s)}" style="fill:none;stroke:${frame};stroke-width:${width};stroke-linejoin:round"/><rect x="${s * 78 - 9}" y="-30" width="18" height="16" rx="6" style="fill:${frame}"/></g>`
    })
    .join('')
  // The bridge runs only between the lenses' inner edges, so the bigger the lenses the shorter it is.
  const [from, to] = [eyes[0] + inner * k + front.x, eyes[1] - inner * k + front.x]
  const y = EYE_Y - 16 * k + front.y
  const bridge =
    to - from > 0.2
      ? `<path d="M${f(from)} ${f(y)}Q${f((from + to) / 2)} ${f(y - 1.1)} ${f(to)} ${f(y)}" style="fill:none;stroke:${frame};stroke-width:${f((width - 3) * PX)};stroke-linecap:round"/>`
      : ''
  return `${shadow}${lenses}${bridge}`
}

/**
 * The pirate patch: a rounded cup over the right eye, the one item that hides an eye, held by a cord that is a quarter of
 * a circle round the cover's top right corner, from the top edge to the right edge through the cup. The cup follows the
 * gaze and the cord's circle grows or shrinks to keep passing through it. Its shadow falls down and to the left.
 */
function patch(on: boolean, look: { x: number; y: number }, eyeX: number) {
  if (!on) return ''
  const [cx, cy] = [eyeX + look.x, EYE_Y + look.y]
  const [w, h, r] = [4.6, 4.9, 1.8]
  const cup = (dx: number, dy: number) =>
    `M${f(cx - w + r + dx)} ${f(cy - h + dy)}H${f(cx + w - r + dx)}Q${f(cx + w + dx)} ${f(cy - h + dy)} ${f(cx + w + dx)} ${f(cy - h + r + dy)}` +
    `V${f(cy + h * 0.2 + dy)}Q${f(cx + w + dx)} ${f(cy + h + dy)} ${f(cx + dx)} ${f(cy + h + dy)}Q${f(cx - w + dx)} ${f(cy + h + dy)} ${f(cx - w + dx)} ${f(cy + h * 0.2 + dy)}` +
    `V${f(cy - h + r + dy)}Q${f(cx - w + dx)} ${f(cy - h + dy)} ${f(cx - w + r + dx)} ${f(cy - h + dy)}Z`
  // The cord: the circle round the top right corner that runs through the cup's middle, from the top edge to the right edge.
  const corner = [COVER.width, 0]
  const radius = Math.hypot(cx - corner[0], cy - corner[1])
  const cord = (dx: number, dy: number) =>
    `M${f(corner[0] - radius + dx)} ${f(corner[1] + dy)}A${f(radius)} ${f(radius)} 0 0 0 ${f(corner[0] + dx)} ${f(corner[1] + radius + dy)}`
  const strap = (color: string, dx: number, dy: number) => `<path d="${cord(dx, dy)}" style="fill:none;stroke:${color};stroke-width:0.9;stroke-linecap:round"/>`
  const shine = `<ellipse cx="${f(cx - 1.6)}" cy="${f(cy - 2)}" rx="1.7" ry="1.1" transform="rotate(-28 ${f(cx - 1.6)} ${f(cy - 2)})" style="fill:color-mix(in oklch, ${INK} 80%, ${LIGHT})"/>`
  return (
    strap(clear(INK, 16), -0.3, 0.5) +
    `<path d="${cup(-0.3, 0.5)}" style="fill:${clear(INK, 16)}"/>` +
    strap(INK, 0, 0) +
    `<path d="${cup(0, 0)}" style="fill:${INK}"/>` +
    shine
  )
}

/** The Christmas hat, cloth rather than cover: red, rising from a puffy white brim that sits straight on the top edge, leaning over and drooping to one side, where a white ball hangs. */
function hat(on: boolean) {
  if (!on) return ''
  const cloth = 'var(--pupil-red)'
  const fold = `color-mix(in oklch, ${cloth} 74%, ${INK})`
  const wool = LIGHT
  const woolShade = `color-mix(in oklch, ${LIGHT} 86%, ${INK})`
  return [
    `<path d="M7 -2C6.4 -12 12.6 -18 21.2 -17.6C29.4 -17.2 35 -12.4 37.4 -6.2L34.6 -5.4C32.8 -9 30.6 -10.4 29 -9.4C28.6 -6.4 31.4 -3.6 34.6 -2Z" style="fill:${cloth}"/>`,
    `<path d="M29 -9.4C30.6 -10.4 32.8 -9 34.6 -5.4L37.4 -6.2C35.6 -10.8 32.4 -14 28.2 -15.6C29.4 -13.6 29.6 -11.4 29 -9.4Z" style="fill:${fold}"/>`,
    `<rect x="4.6" y="-4.4" width="32.8" height="6.2" rx="3.1" style="fill:${wool}"/>`,
    `<path d="M4.7 -1.3H37.3A3.1 3.1 0 0 1 34.3 1.8H7.7A3.1 3.1 0 0 1 4.7 -1.3Z" style="fill:${woolShade}"/>`,
    `<circle cx="37.6" cy="-5" r="2.7" style="fill:${wool}"/>`,
    `<path d="M35.1 -3.9A2.7 2.7 0 0 0 40.2 -4.2A3.2 3.2 0 0 1 35.1 -3.9Z" style="fill:${woolShade}"/>`,
  ].join('')
}

/** One note floating beside the mouth while the pupil whistles; it sways and bobs with `t`. */
function note(amount: number, t: number) {
  if (amount < 0.02) return ''
  const at = `translate(${f(45 + Math.sin(t * 2) * 1)} ${f(22 - Math.abs(Math.sin(t * 2)) * 2)}) rotate(${f(Math.sin(t * 2) * 10)}) scale(${f(amount)})`
  const glyph = 'M2.6 -9.6V0.6M2.6 -9.6Q6 -8.6 7 -5.2'
  return `<g transform="${at}"><g style="fill:none;stroke:${LIGHT};stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"><path d="${glyph}"/><ellipse cx="0.4" cy="0.8" rx="2.4" ry="1.8" transform="rotate(-20 0.4 0.8)"/></g><g style="fill:none;stroke:var(--section-exam);stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round"><path d="${glyph}"/></g><ellipse cx="0.4" cy="0.8" rx="2.4" ry="1.8" transform="rotate(-20 0.4 0.8)" style="fill:var(--section-exam)"/></g>`
}

/** Three Z's drifting up from the mouth of a sleeping pupil, growing and fading as they rise. */
function snore(amount: number, t: number) {
  if (amount < 0.5) return ''
  return [0, 1, 2]
    .map((i) => {
      const phase = (t / 3 + i / 3) % 1
      const size = 2 + phase * 2
      const d = `M0 0h${f(size)}L0 ${f(size)}h${f(size)}`
      const at = `translate(${f(29.6 + phase * 12)} ${f(30 - phase * 18)})`
      const style = (color: string, w: number) => `fill:none;stroke:${color};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round`
      return `<g transform="${at}" style="opacity:${f(Math.sin(Math.PI * (0.15 + phase * 0.85)) * amount)}"><path d="${d}" style="${style(LIGHT, 2.6)}"/><path d="${d}" style="${style('var(--section-guesses)', 1.2)}"/></g>`
    })
    .join('')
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

/** The four side tabs, each drawn at the length its section's count gives, from the lengths `steps` holds, `LIVE.tabs` by default. */
export function tabsMarkup(sections: Sections, steps: readonly (readonly string[])[] = LIVE.tabs) {
  return SECTIONS.map((s, i) => {
    const length = tabLength(s.key, sections)
    if (length <= 0.02) return ''
    const lengths = steps[i]
    return lengths[Math.round(((length - 0.42) / 0.58) * (lengths.length - 1))]
  }).join('')
}

/** The calculator held up in front of the notebook during a sum, in the 128 by 172 box; it pops up with `amount`. */
export function calculatorMarkup(amount: number) {
  if (amount < 0.02) return ''
  const [x, y] = LIVE.calculatorFoot
  const scale = 0.4 + 0.6 * amount
  return `<g transform="translate(${x} ${y}) scale(${f(scale)}) translate(${-x} ${-y})" style="opacity:${f(Math.min(1, amount * 1.6))}">${LIVE.calculator}</g>`
}

/** Everything on the front cover's plane: the seals, the flush, the face, what the pupil wears and the note and Z's beside it. */
export function coverMarkup(seals: Seal[], face: Face | null, lid = 0, worn: Worn = BARE, motion: Motion = STILL) {
  return sealsMarkup(seals) + hat(worn.hat) + (face ? faceMarkup(face, lid, worn, motion) + note(face.note, motion.t) + snore(face.asleep, motion.t) : '')
}

/** What the pupil is doing in its head, shown as an icon in a thought bubble beside it; the names are the 3D pupil's. */
export type Thought = 'dots' | 'link' | 'sum' | 'question' | 'doubt' | 'scribble' | 'gear' | 'lock'

const SIGNS = ['+', '−', '×', '÷', '=']
const CLOUD =
  'M72 10A16.5 16.5 0 0 1 97.7 17A13.9 13.9 0 0 1 111.4 34.8A12.9 12.9 0 0 1 106.6 55A15.4 15.4 0 0 1 85.7 68.2A17 17 0 0 1 58.3 68.2A15.4 15.4 0 0 1 37.4 55A12.9 12.9 0 0 1 32.6 34.8A13.9 13.9 0 0 1 46.3 17A16.5 16.5 0 0 1 72 10Z'
const glyph = (text: string, size = 22) =>
  `<text x="12" y="20" text-anchor="middle" style="font:600 ${size}px var(--font, system-ui);fill:currentColor">${text}</text>`
const ICONS: Record<Thought, { color: string; icon: (t: number) => string }> = {
  dots: { color: 'var(--section-facts)', icon: () => [5, 12, 19].map((x) => `<circle cx="${x}" cy="13" r="2.4"/>`).join('') },
  link: {
    color: 'var(--section-guesses)',
    icon: () => '<circle cx="5" cy="12" r="3.4"/><circle cx="19" cy="12" r="3.4"/><rect x="6" y="10.6" width="12" height="2.8" rx="1.4"/>',
  },
  sum: { color: 'var(--section-facts)', icon: (t) => glyph(SIGNS[Math.floor(t / 0.6) % SIGNS.length], 24) },
  question: { color: 'var(--section-doubts)', icon: (t) => `<g transform="translate(0 ${f(Math.sin(t * 2.4) * 1.2)})">${glyph('?')}</g>` },
  doubt: { color: 'var(--section-doubts)', icon: (t) => `<g transform="rotate(-18 12 12) translate(0 ${f(Math.sin(t * 2.4) * 1.2)})">${glyph('?', 20)}</g>` },
  scribble: {
    color: 'var(--danger)',
    icon: () =>
      '<path d="M3 11c2-5 3 5 5 0s3 5 5 0 3 5 5 0 2 3 3 1M5 17c3-2 6 2 9 0s4 1 5 0" style="fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round"/>',
  },
  gear: {
    color: 'var(--section-facts)',
    icon: () =>
      '<path fill-rule="evenodd" d="M18.3 9.9L20.9 10.5L20.9 13.5L18.3 14.1L17.9 14.9L19.4 17.2L17.2 19.4L14.9 17.9L14.1 18.3L13.5 20.9L10.5 20.9L9.9 18.3L9.1 17.9L6.8 19.4L4.6 17.2L6.1 14.9L5.7 14.1L3.1 13.5L3.1 10.5L5.7 9.9L6.1 9.1L4.6 6.8L6.8 4.6L9.1 6.1L9.9 5.7L10.5 3.1L13.5 3.1L14.1 5.7L14.9 6.1L17.2 4.6L19.4 6.8L17.9 9.1ZM12 9.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6Z"/>',
  },
  lock: {
    color: 'var(--section-doubts)',
    icon: () =>
      '<path d="M8 11V8a4 4 0 0 1 8 0v3" style="fill:none;stroke:currentColor;stroke-width:2.6"/><rect x="4.5" y="10.5" width="15" height="11" rx="2.5"/>',
  },
}

/**
 * Where the thought bubble sits, in the 128 by 172 box: three puffs rising from the right of the forehead, above the right
 * eye, each bigger than the last and each step steeper, to the cloud over the notebook's top right corner.
 */
const BUBBLE = {
  puffs: [
    { x: 85, y: 59, r: 2.2 },
    { x: 95, y: 57, r: 3.3 },
    { x: 102.5, y: 50, r: 5.2 },
  ],
  cloud: { x: 115.5, y: 25, scale: 0.73 },
}
/** The thought bubble at `BUBBLE`, the icon in a section colour. `t` moves the signs of a sum and the floating question marks. */
export function thoughtMarkup(thought: Thought | null, t = 0) {
  if (!thought) return ''
  const puff = 'fill:var(--surface);stroke:var(--border);stroke-width:0.8'
  const puffs = BUBBLE.puffs.map(({ x, y, r }) => `<circle cx="${x}" cy="${y}" r="${r}" style="${puff}"/>`).join('')
  const { cloud: at } = BUBBLE
  const cloud = `<g transform="translate(${at.x} ${at.y}) scale(${at.scale}) translate(-72 -39)"><path d="${CLOUD}" style="fill:var(--surface);stroke:var(--border);stroke-width:1.5"/><g data-icon transform="translate(44.4 12.4) scale(2.3)" style="color:${ICONS[thought].color};fill:currentColor">${ICONS[thought].icon(t)}</g></g>`
  return puffs + cloud
}

/** Only the icon inside a thought bubble at `t`, for redrawing its `data-icon` group while the bubble itself stays. */
export const thoughtIcon = (thought: Thought, t = 0) => ICONS[thought].icon(t)

/** The notebook's markup in a 128 by 172 box: back, tabs, front cover, what is on the cover, then the calculator in front and the thought bubble. */
export function pupilMarkup(
  sections: Sections,
  seals: Seal[],
  face: Face | null,
  lid = 0,
  worn: Worn = BARE,
  motion: Motion = STILL,
  thought: Thought | null = null,
) {
  return `${LIVE.back}${tabsMarkup(sections)}${LIVE.front}<g transform="${LIVE.plane}">${coverMarkup(seals, face, lid, worn, motion)}</g>${face ? calculatorMarkup(face.calculator) + thoughtMarkup(thought, motion.t) : ''}`
}
