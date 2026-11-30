// The stationery drawings: the objects the app uses as icons and the pupil as an isometric notebook.
// Drawn with the Anatomy kit (./anatomy, MIT). Every colour is a token of app/tokens.css, read through the
// --anatomy-* variables that scripts/stationery.mjs renames for components/stationery/Stationery.module.css.
import * as k from './anatomy/iso-kit.mjs'

const S = (paths, style) => k.solidSvg(paths, style)
const L = (d, style) => k.lineSvg(d, style)
const D = (points, style) => k.dotsSvg(points, style)

/** The variables that paint a solid in one token colour: the top is the colour itself, the sides go toward ink. */
const tint = (token) => {
  const c = `var(${token})`
  const mix = (n) => `color-mix(in oklch, ${c} ${100 - n}%, var(--deep))`
  return `--anatomy-paper:${c};--anatomy-face:${c};--anatomy-top:${c};--anatomy-lit-top:${c};--anatomy-shade-3:${mix(7)};--anatomy-shade-2:${mix(13)};--anatomy-shade-1:${mix(19)};--anatomy-shade-0:${mix(26)};--anatomy-hi:${mix(70)};--anatomy-mid:${mix(52)};--anatomy-lo:${mix(38)};--anatomy-faint:${mix(24)}`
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

/** The pupil as a standing notebook in the stationery style: two covers in its colour, the block of pages, the four section tabs, an elastic and its face. */
/** The notebook's parts, back to front: the back cover and pages, the four section tabs, the front cover, and the transform of the front cover's plane. */
function pupilParts(P, token = '--pupil-orange') {
  const COVER = { x: -21, y: -4.2, w: 42, d: 8.4, r: 1.6 }
  const H = 58
  const flat = (svg) =>
    `<g style="${tint(token)};--anatomy-shade-0:var(${token});--anatomy-shade-1:var(${token});--anatomy-shade-2:var(${token});--anatomy-shade-3:var(${token})">${svg}</g>`
  const back =
    flat(S(k.slabOf({ ...COVER, d: 1.4 }, 0, H, P, 3), { tone: 'hi' })) +
    colored(
      '--card',
      S(k.slabOf({ x: -19.6, y: -2.8, w: 39.4, d: 5.6, r: 0.6 }, 1.2, H - 2.4, P, 2), {
        tone: 'hi',
        crease: 'lo',
        inner: L([-1.4, 0, 1.4].map((y) => k.sideSeam({ x: -19.6, y: -2.8, w: 39.4, d: 5.6 + y, r: 0.6 }, H - 1.2, P, 2)).join(''), { tone: 'faint' }),
      }),
    )
  const tabs = ['--section-facts', '--section-guesses', '--section-doubts', '--section-exam'].map((tab, i) =>
    colored(tab, S(k.slabOf({ x: 19, y: -1.2 + i * 0.5, w: 4.6 + i * 0.9, d: 1, r: 0.3 }, 44 - i * 9, 5.6, P, 2), { tone: 'hi' })),
  )
  const FRONT = { x: COVER.x, y: 2.8, w: COVER.w, d: 1.4, r: 1.6 }
  const y = FRONT.y + FRONT.d
  const band = k.segment([13.5, y, 0], [13.5, y, H], P) + k.segment([16, y, 0], [16, y, H], P)
  const front = flat(S(k.slabOf(FRONT, 0, H, P, 3), { tone: 'hi', inner: L(band, { tone: 'mid' }) }))
  return { back, tabs, front, plane: k.sideMatrix([COVER.x, y], H, P, 'left') }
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
export function pupilLive() {
  const P = k.fitProjection(k.boxCorners({ x: -21, y: -4.2, w: 47, d: 8.4 }, 0, 58), 128, 172, { pad: 128 / 14, azimuth: 58 })
  const halo = `<path class="iso-halo" style="filter:blur(${128 / 24}px)" d="${k.haloOf({ x: -21, y: -4.2, w: 42, d: 8.4, r: 1.6 }, 0, 0.1, P)}"/>`
  const { back, tabs, front, plane } = pupilParts(P, '--pupil')
  const svg = (body) => k.figureSvg({ width: 128, height: 172, label: '', body: [body] })
  return { back: svg(halo + back), tabs: tabs.map(svg), front: svg(front), plane }
}

/** One object, drawn for a small box. `token` colours the pencil and the pupil. */
export function icon(name, width = 72, height = width, token) {
  const builders = {
    cards: (P) => cardBox(P, { cards: 5 }),
    pencil: (P) => pencil(P, token),
    ruler: (P) => ruler(P),
    stamp: (P) => stamp(P),
    eraser: (P) => eraser(P),
    pupil: (P) => pupilBook(P, token),
  }
  const box = {
    cards: [{ x: -34, y: -24, w: 68, d: 48 }, 0, 36],
    pencil: [{ x: -52, y: -3, w: 90, d: 6 }, 0, 6],
    ruler: [{ x: -60, y: -9, w: 120, d: 18 }, 0, 2],
    stamp: [{ x: -20, y: -13, w: 40, d: 26 }, 0, 24.4],
    eraser: [{ x: -11, y: -7.4, w: 22, d: 14.8 }, 0, 7.4],
    pupil: [{ x: -21, y: -4.2, w: 47, d: 8.4 }, 0, 58],
  }[name]
  const P = k.fitProjection(k.boxCorners(...box), width, height, { pad: Math.max(2, width / 14), azimuth: name === 'pupil' ? 58 : 42 })
  const halo =
    name === 'pupil'
      ? `<path class="iso-halo" style="filter:blur(${Math.max(2, width / 24)}px)" d="${k.haloOf({ x: -21, y: -4.2, w: 42, d: 8.4, r: 1.6 }, 0, 0.1, P)}"/>`
      : ''
  return k.figureSvg({ width, height, label: '', body: [halo + builders[name](P)], className: 'icon-fig' })
}

/** The pupil seen from the front, for places too small for the isometric notebook: cover, pages, tabs and face. */
export function pupilFront() {
  const c = 'var(--pupil, var(--stationery-hi))'
  const edge = `stroke:var(--stationery-hi);stroke-width:var(--stationery-weight);vector-effect:non-scaling-stroke;stroke-linejoin:round`
  const shade = (n) => `color-mix(in oklch, ${c} ${100 - n}%, var(--stationery-deep))`
  const tabs = ['--section-facts', '--section-guesses', '--section-doubts', '--section-exam']
    .map((t, i) => `<rect x="25" y="${8 + i * 6.5}" width="4.5" height="4.6" rx="0.8" style="fill:var(${t});${edge}"/>`)
    .join('')
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40">',
    tabs,
    `<rect x="4.6" y="2.2" width="23" height="36" rx="2" style="fill:var(--stationery-card);${edge}"/>`,
    `<rect x="2" y="3" width="23.4" height="35.4" rx="2.4" style="fill:${c};${edge}"/>`,
    `<rect x="2.6" y="3.6" width="3.2" height="34.2" rx="1.2" style="fill:${shade(14)};stroke:none"/>`,
    `<path d="M20.4 3.4v34.6" style="fill:none;stroke:${shade(26)};stroke-width:1.4"/>`,
    '<ellipse cx="10.4" cy="17.2" rx="2.6" ry="3.5"/><ellipse cx="18.2" cy="17.2" rx="2.6" ry="3.5"/>',
    '<circle class="glint" cx="11.2" cy="15.9" r="0.9"/><circle class="glint" cx="19" cy="15.9" r="0.9"/>',
    `<path d="M12 24q2.3 2.1 4.6 0" style="fill:none;stroke:var(--stationery-deep);stroke-width:1.2;stroke-linecap:round"/>`,
    '</svg>',
  ].join('')
}

const SHELF = { depth: 56, thick: 16, bracket: 22, pad: 3 }
const screws = (points) => D(points, { size: 0.6, tone: 'hi' })

/**
 * One piece of the shelf board, seen head-on from the pupils' elevation so the board runs level and can stretch to any
 * number of pupils: `middle` is plain and stretches; `left` and `right` are fixed ends with a bracket and screws.
 */
export function shelfPiece(part) {
  const { depth: D, thick: T, bracket: B, pad } = SHELF
  const width = part === 'middle' ? 100 : 32
  const height = Math.ceil(pad * 2 + D * 0.5 + (T + B) * Math.cos(Math.PI / 6))
  const P = { origin: [0, pad + D * 0.5], scale: 1 / Math.sqrt(1.6), azimuth: 90, elevation: 30 }
  const { at } = world(P)
  const board = { middle: { x: -10, w: 120 }, left: { x: 4, w: 60 }, right: { x: -32, w: 60 } }[part]
  const out = []
  if (part !== 'middle') {
    const x = part === 'left' ? 11 : width - 19
    const plate = { x, y: -D * 0.6, w: 8, d: D * 0.6 - 3, r: 1 }
    out.push(S(k.slabOf(plate, -T - B, B, P, 3), { tone: 'hi' }))
    out.push(screws([at([x + 4, -3, -T - 6]), at([x + 4, -3, -T - B + 5])]))
  }
  const plan = { x: board.x, y: -D, w: board.w, d: D, r: 0 }
  out.push(S(k.slabOf(plan, -T, T, P, 4), { tone: 'hi', inner: L(k.sideSeam(plan, -T / 2, P, 4), { tone: 'faint' }) }))
  if (part !== 'middle') {
    const x = part === 'left' ? 15 : width - 15
    out.push(L(k.ring(x, -D * 0.3, 2.4, 0, P, 16), { tone: 'lo' }), screws([at([x, -D * 0.3, 0])]))
  }
  return k.figureSvg({ width, height, label: '', body: [`<g style="${tint('--shelf')}">${out.join('')}</g>`] })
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
  const edge = 'stroke:var(--stationery-hi);stroke-width:var(--stationery-weight);vector-effect:non-scaling-stroke;stroke-linejoin:round'
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">',
    `<polygon points="${star(50, 60, 64)}" style="fill:var(--stationery-halo);opacity:var(--stationery-halo-opacity);filter:blur(5px);stroke:var(--stationery-halo);stroke-width:8;stroke-linejoin:round"/>`,
    `<polygon points="${star(48)}" style="fill:var(--stationery-hi);stroke:var(--stationery-hi);stroke-width:10.6;stroke-linejoin:round"/>`,
    `<polygon points="${star(48)}" style="fill:var(--stationery-card);stroke:var(--stationery-card);stroke-width:9;stroke-linejoin:round"/>`,
    `<polygon points="${star(40, 60, 61)}" style="fill:color-mix(in oklch, ${c} 74%, var(--stationery-deep));stroke:color-mix(in oklch, ${c} 74%, var(--stationery-deep));stroke-width:4;stroke-linejoin:round"/>`,
    `<polygon points="${star(40)}" style="fill:${c};stroke:${c};stroke-width:4;stroke-linejoin:round"/>`,
    `<polygon points="${star(42)}" style="fill:none;${edge}"/>`,
    '</svg>',
  ].join('')
}
