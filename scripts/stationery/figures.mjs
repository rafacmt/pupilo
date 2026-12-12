// The stationery drawings: the objects the app uses as icons and the pupil as an isometric notebook.
// Drawn with the Anatomy kit (./anatomy, MIT). Every colour is a token of app/tokens.css, read through the
// --anatomy-* variables that scripts/stationery.mjs renames for components/stationery/Stationery.module.css.
import * as k from './anatomy/iso-kit.mjs'

const S = (paths, style) => k.solidSvg(paths, style)
const L = (d, style) => k.lineSvg(d, style)
const D = (points, style) => k.dotsSvg(points, style)

/** The variables that paint a solid in one token colour, or a colour made from tokens: the top is the colour itself, the sides go toward ink. */
const tint = (token) => {
  const c = token.startsWith('--') ? `var(${token})` : token
  const mix = (n) => `color-mix(in oklch, ${c} ${100 - n}%, var(--deep))`
  const lit = `color-mix(in oklch, ${c} 84%, var(--card))`
  return `--anatomy-paper:${c};--anatomy-face:${c};--anatomy-top:${lit};--anatomy-lit-top:${lit};--anatomy-shade-3:${mix(7)};--anatomy-shade-2:${mix(13)};--anatomy-shade-1:${mix(19)};--anatomy-shade-0:${mix(26)};--anatomy-hi:${mix(70)};--anatomy-mid:${mix(52)};--anatomy-lo:${mix(38)};--anatomy-faint:${mix(24)}`
}
const colored = (token, svg) => `<g style="${tint(token)}">${svg}</g>`

function world(P) {
  const at = (p) => k.iso(p, P)
  const byDepth = (items) => [...items].sort((a, b) => k.depthOf([a.at[0], a.at[1], a.at[2] ?? 0], P) - k.depthOf([b.at[0], b.at[1], b.at[2] ?? 0], P))
  return { at, byDepth }
}

function cardBox(P, { cards = 7 } = {}) {
  const { at } = world(P)
  const BOX = { x: -34, y: -24, w: 68, d: 48, r: 3 }
  const out = []
  out.push(colored('--pupil-cyan', S(k.slabOf(BOX, 0, 2, P, 4), { tone: 'mid' })))
  // Back wall, then the cards from back to front, then the front wall.
  out.push(colored('--pupil-cyan', S(k.slabOf({ x: BOX.x, y: BOX.y, w: BOX.w, d: 2.4, r: 1 }, 2, 24, P, 3), { tone: 'mid' })))
  out.push(colored('--pupil-cyan', S(k.slabOf({ x: BOX.x, y: BOX.y, w: 2.4, d: BOX.d, r: 1 }, 2, 24, P, 3), { tone: 'mid' })))
  const tabs = ['--section-facts', '--section-guesses', '--section-doubts', '--section-exam']
  for (let i = 0; i < cards; i++) {
    const y = BOX.y + 5 + i * 5.4
    const card = { x: BOX.x + 4, y, w: BOX.w - 8, d: 1.1, r: 0.3 }
    out.push(colored('--card', S(k.slabOf(card, 2, 30, P, 2), { tone: 'hi', crease: 'lo' })))
    if (i % 2 === 0) {
      const tx = card.x + 4 + (i / 2) * 13
      out.push(colored(tabs[(i / 2) % 4], S(k.slabOf({ x: tx, y, w: 12, d: 1.1, r: 0.3 }, 32, 4, P, 2), { tone: 'hi' })))
    }
  }
  out.push(colored('--pupil-cyan', S(k.slabOf({ x: BOX.x + BOX.w - 2.4, y: BOX.y, w: 2.4, d: BOX.d, r: 1 }, 2, 24, P, 3), { tone: 'mid' })))
  out.push(
    colored(
      '--pupil-cyan',
      S(k.slabOf({ x: BOX.x, y: BOX.y + BOX.d - 2.4, w: BOX.w, d: 2.4, r: 1 }, 2, 24, P, 3), {
        tone: 'mid',
        inner: L(k.sideSeam({ x: BOX.x, y: BOX.y + BOX.d - 2.4, w: BOX.w, d: 2.4, r: 1 }, 22, P, 3), { tone: 'faint' }),
      }),
    ),
  )
  // A label holder on the front wall: a small plate with two rivets.
  const front = BOX.y + BOX.d
  out.push(colored('--card', S(k.slabOf({ x: -12, y: front, w: 24, d: 0.8, r: 0.3 }, 9, 9, P, 2), { tone: 'hi', crease: 'lo' })))
  out.push(D([at([-10, front + 0.8, 13.5]), at([10, front + 0.8, 13.5])], { size: 0.45 }))
  return out.join('')
}

function pencil(P, token = '--pupil-yellow') {
  const { at } = world(P)
  const body = { x: -40, y: -3, w: 62, d: 6, r: 2.6 }
  return [
    S(k.slabOf({ x: -52, y: -1.6, w: 6, d: 3.2, r: 1.5 }, 1.4, 3.2, P, 4), { tone: 'hi', crease: 'none' }),
    S(k.slabOf({ x: -47, y: -2.4, w: 8, d: 4.8, r: 2.2 }, 0.6, 4.8, P, 4), { tone: 'hi', crease: 'lo' }),
    colored(token, S(k.slabOf(body, 0, 6, P, 4), { tone: 'hi', inner: L(k.sideSeam(body, 3, P, 4), { tone: 'faint' }) })),
    S(k.slabOf({ x: 22, y: -3, w: 7, d: 6, r: 2.6 }, 0, 6, P, 4), {
      tone: 'mid',
      inner: L(k.sideSeam({ x: 22, y: -3, w: 7, d: 6, r: 2.6 }, 2, P, 4) + k.sideSeam({ x: 22, y: -3, w: 7, d: 6, r: 2.6 }, 4, P, 4), { tone: 'faint' }),
    }),
    colored('--pupil-pink', S(k.slabOf({ x: 29, y: -3, w: 9, d: 6, r: 2.6 }, 0, 6, P, 4), { tone: 'hi' })),
    D([at([-51, 0, 4.6])], { size: 0.6, tone: 'hi' }),
  ].join('')
}

function ruler(P, token = '--pupil-blue') {
  const { at } = world(P)
  const R = { x: -60, y: -9, w: 120, d: 18, r: 2 }
  const t = k.topTicks(R.x + 6, R.x + R.w - 6, 4, 5, R.y + 0.6, 2, [3, 6], P)
  return [
    colored(
      token,
      S(k.slabOf(R, 0, 2, P, 4, 0.4), { tone: 'hi' }) +
        L(t.minor, { tone: 'lo' }) +
        L(t.major, { tone: 'hi' }) +
        L(k.ring(R.x + R.w - 8, R.y + R.d - 6, 2.4, 2, P, 16), { tone: 'mid' }),
    ),
    D([at([R.x + R.w - 8, R.y + R.d - 6, 2])], { size: 0.5, tone: 'hi' }),
  ].join('')
}

function stamp(P, token = '--pupil-purple') {
  const { at } = world(P)
  const RUBBER = { x: -20, y: -13, w: 40, d: 26, r: 1.2 }
  const MOUNT = { x: -19, y: -12, w: 38, d: 24, r: 2 }
  return [
    colored('--pupil-orange', S(k.slabOf(RUBBER, 0, 2.4, P, 3), { tone: 'hi', crease: 'none' })),
    colored(
      token,
      S(k.slabOf(MOUNT, 2.4, 8, P, 4, 0.5), { tone: 'hi', inner: L(k.sideSeam(MOUNT, 6.4, P, 4), { tone: 'faint' }) }) +
        L(k.planOutline(k.insetPlan(MOUNT, 3), 10.4, P, 4), { tone: 'mid' }),
    ),
    colored(token, S(k.cylinder(0, 0, 7, 10.4, 7, P, 32), { tone: 'hi' }) + S(k.cylinder(0, 0, 10, 17.4, 7, P, 40, 1.6), { tone: 'hi' })),
    D([at([0, 0, 24.4])], { size: 0.55, tone: 'hi' }),
  ].join('')
}

function eraser(P) {
  const E = { x: -11, y: -7, w: 22, d: 14, r: 2 }
  const SLEEVE = { x: -4, y: -7.4, w: 15.4, d: 14.8, r: 2 }
  return (
    colored('--pupil-pink', S(k.slabOf(E, 0, 7, P, 4, 0.6), { tone: 'hi' })) +
    colored('--card', S(k.slabOf(SLEEVE, 0, 7.4, P, 4), { tone: 'hi', crease: 'lo', inner: L(k.sideSeam(SLEEVE, 3.7, P, 4), { tone: 'faint' }) }))
  )
}

/** A desk microphone for teaching by speaking: a round base and a thin stem in purple, and a rounded grey head with grille rings. */
function microphone(P) {
  const disc = (r) => ({ x: -r, y: -r, w: 2 * r, d: 2 * r, r })
  const HEAD = disc(7)
  const metal = 'color-mix(in oklch, var(--card) 72%, var(--deep))'
  return [
    colored('--pupil-purple', S(k.slabOf(disc(11), 0, 3, P, 16, 0.6), { tone: 'hi' })),
    colored('--pupil-purple', S(k.slabOf(disc(1.6), 3, 15, P, 8), { tone: 'hi' })),
    colored(
      metal,
      S(k.slabOf(HEAD, 18, 16, P, 16, 3), {
        tone: 'hi',
        inner: L([22, 25, 28, 31].map((z) => k.sideSeam(HEAD, z, P, 16)).join(''), { tone: 'mid' }),
      }),
    ),
  ].join('')
}

/** Three blocks as a staircase that climbs away from the viewer, one step each: the way of teaching step by step. */
function steps(P) {
  return ['--section-facts', '--section-guesses', '--section-exam']
    .map((token, i) => colored(token, S(k.slabOf({ x: -21 + i * 14, y: -9, w: 14, d: 18, r: 1.2 }, 0, 18 - i * 6, P, 3, 0.4), { tone: 'hi' })))
    .join('')
}

/**
 * The spine as a curved band as thick as a cover (1.4): its outer side bows `outer` past the covers' left edge, its inner
 * side `outer - 1.4`, and each end meets a cover's square end face to face. `pagesEdge` is that inner side, where the pages
 * begin, so the page block follows the curve.
 */
const SPINE = { x: -21, half: 4.2, inner: 2.8, outer: 1.8, steps: 12 }
const arcOf = (radiusY, bulge, from, to) =>
  Array.from({ length: SPINE.steps + 1 }, (_, n) => {
    const angle = from + ((to - from) * n) / SPINE.steps
    return [SPINE.x - bulge * Math.cos(angle), radiusY * Math.sin(angle)]
  })
function spineRing() {
  const thick = SPINE.half - SPINE.inner
  return [...arcOf(SPINE.half, SPINE.outer, Math.PI / 2, -Math.PI / 2), ...arcOf(SPINE.inner, SPINE.outer - thick, -Math.PI / 2, Math.PI / 2)]
}
const pagesEdge = () => arcOf(SPINE.inner, SPINE.outer - (SPINE.half - SPINE.inner), Math.PI / 2, -Math.PI / 2)
/** The page block: its right side a rounded rectangle's, its left side the spine's inner curve. */
function pagesRing(right = 19.8, r = 0.6) {
  const y = SPINE.inner
  const corner = (cx, cy, start) =>
    Array.from({ length: 3 }, (_, n) => {
      const angle = ((start + 45 * n) * Math.PI) / 180
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
    })
  return [...corner(right - r, -y + r, -90), ...corner(right - r, y - r, 0), ...pagesEdge()]
}

/** The pupil as a standing notebook in the stationery style: two covers in its colour, the block of pages, the four section tabs, an elastic and its face. */
/** The notebook's parts, back to front: the back cover and pages, the four section tabs, the front cover with its cloth spine band down the left edge, and the transform of the front cover's plane. */
function pupilParts(P, token = '--pupil-orange', pages = '--card', reach = 1) {
  const COVER = { x: -21, y: -4.2, w: 42, d: 8.4, r: 1.6 }
  const H = 58
  const flat = (svg) => colored(token, svg)
  const back =
    flat(S(k.slabOf({ ...COVER, d: 1.4, r: 0 }, 0, H, P, 3), { tone: 'hi' })) +
    // The spine: a curved band as thick as a cover, joining the back cover's end to the front cover's. The camera never
    // sees its outer side, only its top.
    flat(S(k.extrude(spineRing(), 0, H, P, { convex: false }), { tone: 'hi' })) +
    colored(
      pages,
      S(k.extrude(pagesRing(), 1.2, H - 2.4, P), {
        tone: 'hi',
        crease: 'lo',
        inner: L([-1.4, 0, 1.4].map((y) => k.sideSeam({ x: -19.6, y: -2.8, w: 39.4, d: 5.6 + y, r: 0.6 }, H - 1.2, P, 2)).join(''), { tone: 'faint' }),
      }),
    )
  // `reach` is how far a tab stands out past the cover's edge, from 0 to 1 of its full length.
  const tabs = ['--section-facts', '--section-guesses', '--section-doubts', '--section-exam'].map((tab, i) => {
    const end = COVER.x + COVER.w + (19 + 4.6 + i * 0.9 - COVER.x - COVER.w) * reach
    return colored(tab, S(k.slabOf({ x: 19, y: -1.2 + i * 0.5, w: end - 19, d: 1, r: 0.3 }, 44 - i * 9, 5.6, P, 2), { tone: 'hi' }))
  })
  const FRONT = { x: COVER.x, y: 2.8, w: COVER.w, d: 1.4, r: 0 }
  const y = FRONT.y + FRONT.d
  const band = k.segment([13.5, y, 0], [13.5, y, H], P) + k.segment([16, y, 0], [16, y, H], P)
  const plane = k.sideMatrix([COVER.x, y], H, P, 'left')
  // Ink and paper laid over the cover at an opacity, never a colour of its own, so whatever tints the cover shows through.
  const spine = `<g transform="${plane}"><rect x="0" y="0" width="6" height="${H}" style="fill:var(--deep);fill-opacity:0.1"/><rect x="6" y="0" width="0.7" height="${H}" style="fill:var(--card);fill-opacity:0.2"/>${[
    5,
    H - 7,
  ]
    .map((at) => `<rect x="0" y="${at}" width="6" height="1.6" rx="0.5" style="fill:var(--deep);fill-opacity:0.08"/>`)
    .join('')}</g>`
  const front = flat(S(k.slabOf(FRONT, 0, H, P, 3), { tone: 'hi', inner: L(band, { tone: 'lo' }) })) + spine
  return { back, tabs, front, plane }
}

/** The pupil as a standing notebook in the stationery style: two covers in its colour, the block of pages, the four section tabs, an elastic and its face. */
function pupilBook(P, token = '--pupil-orange') {
  const { back, tabs, front, plane } = pupilParts(P, token)
  return (
    back +
    tabs.join('') +
    front +
    `<g class="face" transform="${plane}"><ellipse cx="11" cy="24" rx="3" ry="4.3"/><ellipse cx="25" cy="24" rx="3" ry="4.3"/><circle class="glint" cx="12" cy="22.4" r="1"/><circle class="glint" cx="26" cy="22.4" r="1"/><path d="M15 33.5q3 2.6 6 0"/></g>`
  )
}

/**
 * The live pupil's static parts in a 128 by 172 box, for `components/pupil/Pupil.tsx` to draw its face, tabs and seals
 * on: each part is SVG markup without its root, and `plane` maps the front cover's 42 by 58 units to the box.
 */
const TAB_STEPS = 8
const TAB_REACHES = Array.from({ length: TAB_STEPS }, (_, n) => 0.42 + (0.58 * n) / (TAB_STEPS - 1))
const SECTION_TABS = ['--section-facts', '--section-guesses', '--section-doubts', '--section-exam']

export function pupilLive() {
  const P = k.fitProjection(k.boxCorners({ x: -21, y: -4.2, w: 47, d: 8.4 }, 0, 58), 128, 172, { pad: 128 / 14, azimuth: 58 })
  const halo = `<path class="iso-halo" style="filter:blur(${128 / 24}px)" d="${k.haloOf({ x: -21, y: -4.2, w: 42, d: 8.4, r: 1.6 }, 0, 0.1, P)}"/>`
  const { back, front, plane } = pupilParts(P, '--pupil')
  const svg = (body) => k.figureSvg({ width: 128, height: 172, label: '', body: [body] })
  const { calculator, foot } = heldCalculator(P)
  // Each tab at TAB_STEPS lengths, from the shortest a tab shows at (0.42 of its reach) to full, for the live pupil to pick by its section's count.
  const steps = TAB_REACHES.map((reach) => pupilParts(P, '--pupil', '--card', reach).tabs)
  const tabs = steps[0].map((_, i) => steps.map((step) => svg(step[i])))
  return { back: svg(halo + back), tabs, front: svg(front), plane, calculator: svg(calculator), calculatorFoot: foot, projection: P }
}

/** A calculator held up in front of the notebook, low and to one side: a paper body with a screen and nine keys on its face. `foot` is the point it pops up from. */
function heldCalculator(P) {
  const BODY = { x: 2, y: 9, w: 14, d: 2.2, r: 1.4 }
  const [BASE, TOP] = [2, 20]
  const face = k.sideMatrix([BODY.x, BODY.y + BODY.d], TOP, P, 'left')
  const key = (u, v, fill) => `<rect x="${u}" y="${v}" width="2.9" height="2.2" rx="0.6" style="fill:${fill}"/>`
  const keys = [0, 1, 2].flatMap((row) =>
    [0, 1, 2].map((column) =>
      key(1.6 + column * 3.9, 6.6 + row * 3.2, row === 2 && column === 2 ? 'var(--section-doubts)' : 'color-mix(in oklch, var(--card) 80%, var(--deep))'),
    ),
  )
  const calculator =
    colored('--card', S(k.slabOf(BODY, BASE, TOP - BASE, P, 3), { tone: 'hi' })) +
    `<g transform="${face}"><rect x="1.6" y="1.6" width="10.8" height="3.6" rx="0.8" style="fill:var(--section-facts)"/>${keys.join('')}</g>`
  return { calculator, foot: k.iso([BODY.x + BODY.w / 2, BODY.y + BODY.d, BASE], P).map((n) => +n.toFixed(2)) }
}

const LINE = (color, w = 1.1) => `fill:none;stroke:${color};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round`

/** A report card standing in a blue folder on a small easel: the card with its ruled rows, a column of marks and a star sticker. */
function reportCard(P) {
  const FOLDER = { x: -20, y: -1.5, w: 40, d: 3, r: 1.2 }
  const stand = colored('--pupil-blue', S(k.slabOf({ x: -12, y: -10, w: 24, d: 2, r: 0.6 }, 0, 1.6, P, 2), { tone: 'hi' }))
  const strut = colored('--pupil-blue', S(k.slabOf({ x: -1.5, y: -9, w: 3, d: 8, r: 0.6 }, 0, 24, P, 2), { tone: 'hi' }))
  const folder = colored('--pupil-blue', S(k.slabOf(FOLDER, 0, 40, P, 3, 0.4), { tone: 'hi' }))
  const face = k.sideMatrix([FOLDER.x, FOLDER.y + FOLDER.d], 40, P, 'left')
  const rows = [15, 23, 31]
    .map(
      (y) =>
        `<path d="M6 ${y}h16" style="${LINE('var(--anatomy-lo)', 1)}"/><rect x="26" y="${y - 2.2}" width="6" height="4.4" rx="0.8" style="${LINE('var(--anatomy-mid)', 1)}"/>`,
    )
    .join('')
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const r = i % 2 ? 2.8 : 6
    return `${(31 + Math.cos(a) * r).toFixed(2)} ${(7 + Math.sin(a) * r).toFixed(2)}`
  }).join(' ')
  const card = `<g transform="${face}"><g style="${tint('--card')}"><rect x="2.6" y="2.6" width="34.8" height="34.8" rx="1" style="fill:var(--card)"/>${rows}</g><polygon points="${star}" style="fill:var(--pupil-yellow);stroke:var(--pupil-yellow);stroke-width:0.8;stroke-linejoin:round"/></g>`
  return stand + strut + folder + card
}

/** A slate for the class standing on two legs: a wooden frame, a board in a deep green, chalk writing and a stick of chalk on the tray. */
function slate(P) {
  const FRAME = { x: -25, y: -1.6, w: 50, d: 3.2, r: 1.2 }
  const [low, high] = [8, 40]
  const wood = (plan, z0, height) => colored('--pupil-orange', S(k.slabOf(plan, z0, height, P, 2), { tone: 'hi' }))
  const legs = [-18, 16].map((x) => wood({ x, y: -3.6, w: 2.4, d: 2.4, r: 0.6 }, 0, high + 4))
  const back = wood({ x: -1.2, y: -11, w: 2.4, d: 2.4, r: 0.6 }, 0, high - 2)
  const frame = colored('--pupil-orange', S(k.slabOf(FRAME, low, high - low, P, 3, 0.3), { tone: 'hi' }))
  const face = k.sideMatrix([FRAME.x, FRAME.y + FRAME.d], high, P, 'left')
  const green = 'color-mix(in oklch, var(--section-exam) 42%, var(--deep))'
  const squiggle = (y, from, to) =>
    `M${Array.from({ length: 21 }, (_, i) => `${(from + ((to - from) * i) / 20).toFixed(2)} ${(y + Math.sin(i * 1.4) * 0.9).toFixed(2)}`).join('L')}`
  const board = `<g transform="${face}"><rect x="3" y="3" width="44" height="26" rx="0.8" style="fill:${green}"/><path d="${squiggle(10, 7, 31)}" style="${LINE('var(--card)')}"/><path d="${squiggle(17, 7, 24)}" style="${LINE('var(--card)')}"/><path d="M7 23.5h8" style="${LINE('var(--card)')}"/></g>`
  const tray = wood({ x: -23, y: 1.6, w: 46, d: 3, r: 0.6 }, low - 2, 2)
  const chalk = colored('--card', S(k.slabOf({ x: 4, y: 2, w: 9, d: 1.8, r: 0.8 }, low, 1.6, P, 3), { tone: 'hi', crease: 'lo' }))
  return back + legs[0] + frame + board + tray + chalk + legs[1]
}

/**
 * A guidebook lying open on its back: a purple cover, two blocks of pages that rise from the gutter to thick outer
 * edges, a question mark on the left page, ruled lines on the right one and a ribbon over the front edge.
 */
function guidebook(P) {
  const { at } = world(P)
  const [EDGE, NEAR, FAR, BASE, TOP] = [26, 15, -15, 2, 15]
  const lift = (x) => BASE + 0.6 + (TOP - BASE - 0.6) * (Math.abs(x) / EDGE) ** 0.55
  const surface = ([x, y]) => at([x, y, lift(x)])
  const span = (from, to, n = 16) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
  const poly = (points, fill) =>
    `<path style="fill:var(--anatomy-${fill});stroke:var(--anatomy-hi);stroke-width:var(--anatomy-weight);stroke-linejoin:round;vector-effect:non-scaling-stroke" d="${k.pathOf(points, true)}"/>`
  const line = (points, extra) =>
    `<path style="fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;${extra}" d="${k.pathOf(points)}"/>`
  const half = (side) => {
    const xs = span(0, side * EDGE)
    const top = poly([...xs.map((x) => surface([x, FAR])), ...xs.reverse().map((x) => surface([x, NEAR]))], 'top')
    xs.reverse()
    const front = poly([...xs.map((x) => surface([x, NEAR])), at([side * EDGE, NEAR, BASE]), at([0, NEAR, BASE])], 'shade-2')
    const leaves = [0.35, 0.65]
      .map((f) =>
        line(
          xs.slice(4).map((x) => at([x, NEAR, BASE + (lift(x) - BASE) * f])),
          'stroke:var(--anatomy-faint);stroke-width:0.8',
        ),
      )
      .join('')
    const edge = side > 0 ? poly([surface([EDGE, FAR]), surface([EDGE, NEAR]), at([EDGE, NEAR, BASE]), at([EDGE, FAR, BASE])], 'shade-1') : ''
    return top + edge + front + leaves
  }
  const rows = [-9, -4, 1, 6]
    .map((y) =>
      line(
        span(5, y === 6 ? 14 : 22, 8).map((x) => surface([x, y])),
        'stroke:var(--anatomy-lo);stroke-width:var(--anatomy-weight)',
      ),
    )
    .join('')
  const ink = 'color-mix(in oklch, var(--pupil-purple) 80%, var(--deep))'
  const upright = ([u, v]) => surface([-13 + v * 0.7, -u + v * 0.6])
  const hook = Array.from({ length: 19 }, (_, i) => {
    const a = Math.PI + (i / 18) * 1.5 * Math.PI
    return [Math.cos(a) * 4.4, -3 + Math.sin(a) * 4.4]
  })
  const mark = line([...hook, [0, 3.4]].map(upright), `stroke:${ink};stroke-width:1.6`)
  const [dx, dy] = upright([0, 7.6])
  const dot = `<circle cx="${dx.toFixed(2)}" cy="${dy.toFixed(2)}" r="1.1" style="fill:${ink}"/>`
  return [
    colored('--pupil-purple', S(k.slabOf({ x: -29, y: -17, w: 58, d: 34, r: 2 }, 0, BASE, P, 4, 0.3), { tone: 'hi' })),
    colored('--pupil-pink', S(k.slabOf({ x: -1.4, y: 15, w: 2.8, d: 7, r: 0.2 }, BASE, 0.4, P, 2), { tone: 'hi', crease: 'none' })),
    colored('--card', half(-1)),
    mark,
    dot,
    colored('--card', half(1) + rows),
  ].join('')
}

const ICON_BOXES = {}
const iconProjection = (box, name, width, height) => {
  ICON_BOXES[name] = box
  return k.fitProjection(k.boxCorners(...box), width, height, { pad: Math.max(2, width / 14), azimuth: name === 'pupil' ? 58 : 42 })
}

/** How far below an icon's drawing its square box ends, as a fraction of its width, so a row of icons can stand on one line. */
export function iconSeat(name, width = 72) {
  const box = ICON_BOXES[name]
  const P = iconProjection(box, name, width, width)
  const bottom = Math.max(...k.boxCorners(...box).map((p) => k.iso(p, P)[1]))
  return Number(((width - bottom) / width).toFixed(4))
}

/** One object, drawn for a small box. `token` colours the pencil and the pupil. */
export function icon(name, width = 72, height = width, token) {
  const builders = {
    cards: (P) => cardBox(P, { cards: 5 }),
    pencil: (P) => pencil(P, token),
    ruler: (P) => ruler(P),
    stamp: (P) => stamp(P),
    eraser: (P) => eraser(P),
    report: (P) => reportCard(P),
    slate: (P) => slate(P),
    guide: (P) => guidebook(P),
    mic: (P) => microphone(P),
    steps: (P) => steps(P),
    pupil: (P) => pupilBook(P, token),
  }
  const box = {
    cards: [{ x: -34, y: -24, w: 68, d: 48 }, 0, 36],
    pencil: [{ x: -52, y: -3, w: 90, d: 6 }, 0, 6],
    ruler: [{ x: -60, y: -9, w: 120, d: 18 }, 0, 2],
    stamp: [{ x: -20, y: -13, w: 40, d: 26 }, 0, 24.4],
    eraser: [{ x: -11, y: -7.4, w: 22, d: 14.8 }, 0, 7.4],
    report: [{ x: -20, y: -10, w: 40, d: 11.5 }, 0, 40],
    slate: [{ x: -25, y: -12, w: 50, d: 16 }, 0, 44],
    guide: [{ x: -29, y: -17, w: 58, d: 39 }, 0, 15],
    mic: [{ x: -11, y: -11, w: 22, d: 22 }, 0, 34],
    steps: [{ x: -21, y: -9, w: 42, d: 18 }, 0, 18],
    pupil: [{ x: -21, y: -4.2, w: 47, d: 8.4 }, 0, 58],
  }[name]
  const P = iconProjection(box, name, width, height)
  const foot = name === 'pupil' ? { x: -21, y: -4.2, w: 42, d: 8.4, r: 1.6 } : { ...box[0], r: 3 }
  const halo = `<path class="iso-halo" style="filter:blur(${Math.max(2, width / 24)}px)" d="${k.haloOf(foot, 0, 0.1, P)}"/>`
  return k.figureSvg({ width, height, label: '', body: [halo + builders[name](P)], className: 'icon-fig' })
}

/**
 * The pupil seen from the front, for places too small for the isometric notebook: cover, pages, tabs and face, in the
 * live notebook's proportions as the shelf shows them. The cover is the live front cover's 42 units of width scaled to fit
 * the box, and 0.78 as wide as it is tall, as the cover reads on the shelf, with its spine band and elastic where the
 * live one has them; the face is in a `data-face` group in the cover's units, at the same scale and as far down the
 * cover as on the live one, which the app redraws with the live pupil's face.
 */
export function pupilFront(c = 'var(--pupil, var(--stationery-hi))', ghost = false) {
  const edge = 'stroke:none'
  const shade = (n) => `color-mix(in oklch, ${c} ${100 - n}%, var(--stationery-deep))`
  const s = 35.4 / 58
  const [x0, y0, w] = [2, 3, 42 * s]
  const h = w / 0.78
  const at = (x) => (x0 + x * s).toFixed(2)
  // The face's middle, 28 of the cover's 58 units down, keeps its place on the shorter cover.
  const faceY = y0 + 28 * (h / 58 - s)
  // The tabs are drawn by the app at its sections' lengths, from `pupilFrontTabs`, into this empty group; a new pupil has none.
  const tabs = ghost ? '' : '<g data-tabs></g>'
  const face = ghost
    ? [pressedPlus(Number(at((6.7 + 34.45) / 2)), y0 + h / 2, 4, 1.4, c)]
    : [
        `<g class="face" transform="translate(${x0} ${faceY.toFixed(2)}) scale(${s.toFixed(4)})"><ellipse cx="11" cy="24" rx="3" ry="4.3"/><ellipse cx="25" cy="24" rx="3" ry="4.3"/><circle class="glint" cx="12" cy="22.4" r="1"/><circle class="glint" cx="26" cy="22.4" r="1"/><path d="M15 33.5q3 2.6 6 0"/></g>`,
      ]
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 36">',
    tabs,
    `<rect x="${x0 + 2.4}" y="${y0 - 0.8}" width="${(w - 1.6).toFixed(2)}" height="${(h + 0.6).toFixed(2)}" rx="2" style="fill:${ghost ? GHOST_PAGES : 'var(--stationery-card)'};${edge}"/>`,
    `<rect x="${x0}" y="${y0}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="2.4" style="fill:${c};${edge}"/>`,
    `<rect x="${x0 + 0.6}" y="${y0 + 0.6}" width="${(6.7 * s - 0.6).toFixed(2)}" height="${(h - 1.2).toFixed(2)}" rx="1.2" style="fill:${shade(14)};stroke:none"/>`,
    `<path d="M${at(34.45)} ${y0 + 0.4}v${(h - 0.8).toFixed(2)}" style="fill:none;stroke:${shade(26)};stroke-width:1.4"/>`,
    ...face,
    '</svg>',
  ].join('')
}

/** `pupilFront`'s four tabs, each at TAB_STEPS lengths, standing out from 0.42 of their reach to all of it, for the app to pick by its sections' counts. */
export function pupilFrontTabs() {
  const s = 35.4 / 58
  const [x0, y0, w] = [2, 3, 42 * s]
  const h = w / 0.78
  return SECTION_TABS.map((t, i) =>
    TAB_REACHES.map(
      (reach) =>
        `<rect x="${(x0 + w - 0.6).toFixed(2)}" y="${(y0 + (5 + i * 6.5) * (h / 35.4)).toFixed(2)}" width="${(0.6 + 2.8 * reach).toFixed(2)}" height="4.6" rx="0.8" style="fill:var(${t});stroke:none"/>`,
    ),
  )
}

/** The empty place for a new pupil, from the front: `pupilFront` in the blank notebook's grey, faint, with a "+" pressed where the face is. */
export function pupilFrontGhost() {
  return pupilFront(GHOST, true)
}

/**
 * The shelf's view: an oblique projection with the shelf's length level and its depth receding up and to the right,
 * so a row of books on it stays level. It is the kit's camera turned to look along the same direction, followed by one
 * flat transform, so the kit decides which faces show exactly as it does for its own views.
 */
const OBLIQUE = (() => {
  const c = 0.62 * Math.cos((36 * Math.PI) / 180)
  const d = 0.62 * Math.sin((36 * Math.PI) / 180)
  const A = Math.atan2(1, c)
  const E = Math.atan(d * Math.sin(A))
  const k = Math.sqrt(1.6)
  const m22 = 1 / (Math.cos(E) * k)
  const m = [1 / (Math.sin(A) * k), (-m22 * Math.cos(A) * Math.sin(E)) / Math.sin(A), 0, m22]
  const P = { origin: [0, 0], scale: 1, azimuth: (A * 180) / Math.PI, elevation: (E * 180) / Math.PI }
  return { P, c, d, at: ([x, y, z]) => [x - c * y, d * y - z], matrix: `matrix(${m.map((n) => n.toFixed(5)).join(' ')} 0 0)` }
})()

const box = (minX, minY, maxX, maxY) => `${minX.toFixed(2)} ${minY.toFixed(2)} ${(maxX - minX).toFixed(2)} ${(maxY - minY).toFixed(2)}`
const oblique = (viewBox, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><g transform="${OBLIQUE.matrix}">${body}</g></svg>`

/** Where a book stands: its front cover's bottom edge at depth `FRONT`, behind the board's front edge at `SHELF.front`. */
const FRONT = 4.2
const SHELF = { length: 200, front: FRONT + 6, back: FRONT - 30, thick: 6, panel: 22, bracket: 10, cap: 36 }
const BOOK_BOX = { minX: -21 - OBLIQUE.c * FRONT - 2, maxX: 27 + OBLIQUE.c * FRONT + 2, minY: -OBLIQUE.d * FRONT - 61, maxY: OBLIQUE.d * FRONT }

/** A pupil standing on the shelf, in the shelf's view, with a contact shadow under it. Its box ends at the cover's bottom edge. */
export function shelfBook() {
  const P = OBLIQUE.P
  const { back, front, plane } = pupilParts(P, '--pupil')
  const shadow = `<path class="iso-halo" style="filter:blur(2.4px);opacity:calc(var(--stationery-halo-opacity) * 1.6)" d="${k.haloOf({ x: -22, y: -4.6, w: 47, d: 9.6, r: 2 }, 0, 0.1, P)}"/>`
  const face = `<g class="face" transform="${plane}"><ellipse cx="11" cy="24" rx="3" ry="4.3"/><ellipse cx="25" cy="24" rx="3" ry="4.3"/><circle class="glint" cx="12" cy="22.4" r="1"/><circle class="glint" cx="26" cy="22.4" r="1"/><path d="M15 33.5q3 2.6 6 0"/></g>`
  return oblique(box(BOOK_BOX.minX, BOOK_BOX.minY, BOOK_BOX.maxX, BOOK_BOX.maxY), shadow + back + '<g data-tabs></g>' + front + face)
}

/** `shelfBook`'s four tabs, each at TAB_STEPS lengths, in the shelf's view, for the app to draw into its `data-tabs` group by its sections' counts. */
export function shelfTabs() {
  const steps = TAB_REACHES.map((reach) => pupilParts(OBLIQUE.P, '--pupil', '--card', reach).tabs)
  return steps[0].map((_, i) => steps.map((step) => step[i]))
}

/** The empty place for a new pupil: the blank notebook's grey mixed toward the page, a little paler for the pages, so it is faint and still opaque. */
const GHOST = 'color-mix(in oklch, var(--pupil-blank) 55%, var(--page))'
const GHOST_PAGES = 'color-mix(in oklch, var(--pupil-blank) 42%, var(--page))'
/**
 * A "+" pressed into a cover, centred on (`cx`, `cy`) with equal arms: a dark stroke over a wider, lighter one on the
 * same centre line, so the pressed edge shows evenly on every side and does not read as a shift.
 */
const pressedPlus = (cx, cy, arm, width, c) => {
  const d = `M${cx - arm} ${cy}h${2 * arm}M${cx} ${cy - arm}v${2 * arm}`
  const line = (w, color) => `<path d="${d}" style="fill:none;stroke:${color};stroke-width:${w};stroke-linecap:round"/>`
  return line(width * 1.9, `color-mix(in oklch, ${c} 70%, var(--card))`) + line(width, `color-mix(in oklch, ${c} 55%, var(--deep))`)
}

/**
 * The empty place on the shelf: the same notebook as `shelfBook` with no tabs, its covers and spine band in the blank
 * notebook's grey and faint, with a "+" pressed into the cover where a pupil has its face.
 */
export function shelfGhost() {
  const P = OBLIQUE.P
  const { back, front, plane } = pupilParts(P, GHOST, GHOST_PAGES)
  // The cover face runs from the spine band (6.7) to the elastic (34.5) and over the cover's 58 units of height.
  const plus = `<g transform="${plane}">${pressedPlus((6.7 + 34.5) / 2, 58 / 2, 5, 1.6, GHOST)}</g>`
  return oblique(box(BOOK_BOX.minX, BOOK_BOX.minY, BOOK_BOX.maxX, BOOK_BOX.maxY), back + front + plus)
}

/**
 * The shelf in the shelf's view: a board with its thickness, a short back panel, a bracket under each end and a screw
 * on the top face near each end. `left`, `middle` and `right` are windows on the same drawing: the ends are fixed,
 * the middle is plain and stretches to any length.
 */
export function shelfPiece(part) {
  const P = OBLIQUE.P
  const { at } = OBLIQUE
  const { length: Lx, front: yf, back: yb, thick: T, panel, bracket: B, cap } = SHELF
  const out = []
  out.push(S(k.slabOf({ x: 0, y: yb - 2, w: Lx, d: 2, r: 0 }, 0, panel, P, 3), { tone: 'hi' }))
  for (const x of [9, Lx - 17]) {
    out.push(S(k.slabOf({ x, y: yb + 4, w: 8, d: yf - yb - 8, r: 1 }, -T - B, B, P, 3), { tone: 'hi' }))
    out.push(D([at([x + 4, yf - 4, -T - 4]), at([x + 4, yf - 4, -T - B + 4])], { size: 0.6, tone: 'hi' }))
  }
  const plan = { x: 0, y: yb, w: Lx, d: yf - yb, r: 0 }
  out.push(S(k.slabOf(plan, -T, T, P, 4), { tone: 'hi', inner: L(k.sideSeam(plan, -T / 2, P, 4), { tone: 'faint' }) }))
  for (const x of [13, Lx - 13]) out.push(L(k.ring(x, (yf + yb) / 2, 2, 0, P, 16), { tone: 'lo' }))
  const [minX, maxX] = [at([0, yf, 0])[0] - 1, at([Lx, yb, 0])[0] + 1]
  const [minY, maxY] = [at([0, yb - 2, panel])[1] - 1, at([0, yf, -T - B])[1] + 1]
  const window = { left: [minX, minX + cap], middle: [minX + 60, minX + 100], right: [maxX - cap, maxX] }[part]
  return oblique(box(window[0], minY, window[1], maxY), `<g style="${tint('--shelf')}">${out.join('')}</g>`)
}

/**
 * The wall shelf in the shelf's view: one floating grey board with rounded ends and a soft shadow on the wall under
 * it. `left`, `middle` and `right` are windows on the same drawing, in the same boxes as `shelfPiece`, so `SHELF`
 * lays out both: the ends are fixed, the middle is plain and stretches.
 */
export function wallPiece(part) {
  const P = OBLIQUE.P
  const { at } = OBLIQUE
  const { length: Lx, front: yf, back: yb, thick: T, panel, bracket: B, cap } = SHELF
  const plan = { x: 0, y: yb, w: Lx, d: yf - yb, r: 3 }
  const out = [
    `<path class="iso-halo" style="filter:blur(3px)" d="${k.haloOf(plan, -T - 5, 0.1, P)}"/>`,
    colored('--shelf-edge', S(k.slabOf(plan, -T, T, P, 6, 0.6), { tone: 'hi' })),
  ]
  const [minX, maxX] = [at([0, yf, 0])[0] - 1, at([Lx, yb, 0])[0] + 1]
  const [minY, maxY] = [at([0, yb - 2, panel])[1] - 1, at([0, yf, -T - B])[1] + 1]
  const window = { left: [minX, minX + cap], middle: [minX + 60, minX + 100], right: [maxX - cap, maxX] }[part]
  return oblique(box(window[0], minY, window[1], maxY), out.join(''))
}

/** The numbers the shelf's layout needs, in the shelf's units: the width of a book's box, of an end, and how far the shelf reaches below a book's feet. */
export function shelfLayout() {
  const { at } = OBLIQUE
  return { book: BOOK_BOX.maxX - BOOK_BOX.minX, cap: SHELF.cap, below: at([0, SHELF.front, -SHELF.thick - SHELF.bracket])[1] + 1 - BOOK_BOX.maxY }
}

/**
 * A star sticker, the kind put on a notebook page when the work is done: a die-cut paper edge, a raised star in the
 * pupil's colour with its side shaded toward ink, and a soft shadow. The same sticker at any score.
 */
export function starSticker() {
  const star = (r, cx = 60, cy = 58) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2
      const radius = i % 2 ? r * 0.48 : r
      return `${(cx + Math.cos(a) * radius).toFixed(2)} ${(cy + Math.sin(a) * radius).toFixed(2)}`
    }).join(' ')
  const c = 'var(--pupil, var(--stationery-hi))'
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">',
    `<polygon points="${star(50, 60, 64)}" style="fill:var(--stationery-halo);opacity:var(--stationery-halo-opacity);filter:blur(5px);stroke:var(--stationery-halo);stroke-width:8;stroke-linejoin:round"/>`,
    `<polygon points="${star(48)}" style="fill:var(--stationery-card);stroke:var(--stationery-card);stroke-width:9;stroke-linejoin:round"/>`,
    `<polygon points="${star(40, 60, 61)}" style="fill:color-mix(in oklch, ${c} 74%, var(--stationery-deep));stroke:color-mix(in oklch, ${c} 74%, var(--stationery-deep));stroke-width:4;stroke-linejoin:round"/>`,
    `<polygon points="${star(40)}" style="fill:${c};stroke:${c};stroke-width:4;stroke-linejoin:round"/>`,
    '</svg>',
  ].join('')
}
