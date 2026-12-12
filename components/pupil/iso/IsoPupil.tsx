'use client'

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type Ref, type RefObject, useEffect, useImperativeHandle, useRef } from 'react'
import { BARE, type Worn } from '../../../lib/badges'
import type { PupilEvent } from '../../../lib/core/events'
import { useText } from '../../../lib/i18n'
import { reducedMotion } from '../../../lib/preferences'
import { usePreferences } from '../../../lib/storage'
import { LIVE } from '../../stationery/figures'
import stationery from '../../stationery/Stationery.module.css'
import { afterFailures, DIZZY_WHIRL, POKE_WINDOW, pokedFace } from '../3d/reactions'
import type { PupilHandle } from '../Drawn'
import { calculatorMarkup, coverMarkup, EYE_Y, EYES, type Seal, sealsMarkup, type Thought, thoughtMarkup } from '../drawing'
import styles from '../Pupil.module.css'
import { ARRIVAL_SECONDS, chatter, EXPRESSIONS, type Expression, easeFace, NEUTRAL, REACTIONS, type Sections, WAKE_SECONDS } from '../reactions'
import { createBody } from './body'
import iso from './IsoPupil.module.css'
import { BOX, FRAME, type IsoBody, MARGIN, planeMatrix, TOWARD_VIEWER, type Vec3 } from './projection'
import { paint } from './renderer'
import { coast, orient, printedPlane } from './turn'
import { TWEMOJI } from './twemoji'

const NONE: Seal[] = []
const BLINK_MS = 140
/** A quick poke still shows a whole wink: the eye stays shut at least this long. */
const WINK_MS = 120
/** How long a poked face holds after the poke ends, before it calms down. */
const SETTLE_MS = { annoyed: 900, angry: 2500 }
/** The radius, in the cover's units, round each eye that takes a poke. */
const EYE_HIT = 5.5
const OPEN_MS = 600
/** The breath's length, in seconds, the same as `breathe` in IsoPupil.module.css. */
const BREATH = 3.6
/** How many canvas pixels each screen pixel gets: drawn larger, then shrunk, for smooth edges. */
const SUPERSAMPLE = 2

const MOTIONS = {
  hop: {
    frames: [
      { transform: 'none' },
      { transform: 'scale(1.04, 0.94)', offset: 0.18 },
      { transform: 'translateY(-9%) scale(0.97, 1.04)', offset: 0.5 },
      { transform: 'scale(1.03, 0.97)', offset: 0.82 },
      { transform: 'none' },
    ],
    duration: 520,
  },
  tilt: { frames: [{ transform: 'none' }, { transform: 'rotate(-4deg)', offset: 0.35 }, { transform: 'none' }], duration: 900 },
  lean: { frames: [{ transform: 'none' }, { transform: 'rotate(3deg)', offset: 0.4 }, { transform: 'none' }], duration: 1100 },
  laugh: {
    frames: [
      { transform: 'none' },
      { transform: 'translateY(-3%) scale(1.01, 0.99)', offset: 0.15 },
      { transform: 'none', offset: 0.3 },
      { transform: 'translateY(-3%) scale(1.01, 0.99)', offset: 0.45 },
      { transform: 'none', offset: 0.6 },
      { transform: 'translateY(-2%)', offset: 0.75 },
      { transform: 'none' },
    ],
    duration: 1100,
  },
  arrive: {
    frames: [
      { transform: 'translateY(40%)', opacity: 0 },
      { transform: 'translateY(-4%)', opacity: 1, offset: 0.75 },
      { transform: 'none', opacity: 1 },
    ],
    duration: ARRIVAL_SECONDS * 1000,
  },
} satisfies Record<string, { frames: Keyframe[]; duration: number }>

/** How far the eyes follow the pointer, as a share of how far `look` can move them. */
const FOLLOW = 0.85
/** How long the eyes take to catch up with the pointer, in seconds: about two thirds of the way in this time. */
const LOOK_LAG = 0.18

const MOTION_OF: Partial<Record<Expression, keyof typeof MOTIONS>> = { confused: 'tilt', unsure: 'tilt', curious: 'lean', laughing: 'laugh' }

/** The parts of a face that keep moving while they show: the search, the shaped eyes, the note and the breath. */
const ALIVE = ['scan', 'heart', 'star', 'swirl', 'note', 'asleep', 'laugh'] as const

/** The soft shadow under the notebook, the first path of the drawn pupil's back. */
const HALO = LIVE.back.match(/<path style="fill:var\(--stationery-halo\)[^>]*\/>/)?.[0] ?? ''

/** Ink laid over the cover at an opacity, so it darkens whatever colour is under it, the flush included. */
const SHADE = (opacity: number) => ({ fill: 'var(--stationery-deep)', fillOpacity: opacity })
/**
 * The cloth spine band, in the cover plane's 42 by 58 units, as the drawn pupil has it on its cover. It has no colour of
 * its own: it darkens (or, the strip beside it, lightens) the cover beneath it.
 */
const BAND = (
  <>
    <rect x="0" y="0" width="6" height="58" style={SHADE(0.1)} />
    <rect x="6" y="0" width="0.7" height="58" style={{ fill: 'var(--stationery-card)', fillOpacity: 0.2 }} />
    {[5, 51].map((y) => (
      <rect key={y} x="0" y={y} width="6" height="1.6" rx="0.5" style={SHADE(0.08)} />
    ))}
  </>
)

/**
 * Where stickers go on the cover, in its units, in the order they are put on: corners above and below the face, never
 * over the spine band or the elastic. Each sits a little askew, as a sticker pressed on by hand. The face draws over them.
 */
const STICKER_SLOTS = [
  { x: 27, y: 9, turn: 10 },
  { x: 13.5, y: 50, turn: -12 },
  { x: 28, y: 49, turn: 6 },
  { x: 13, y: 9, turn: -8 },
] as const

/** The elastic band down the cover's right side, a Moleskine's: its middle, its width, and how far a pull can stretch it. */
const ELASTIC = { x: 35.75, width: 2.6, reach: 11 }
/** The elastic's colour when none is chosen: a dark shade of the cover. */
export const ELASTIC_DARK = 'color-mix(in oklch, var(--pupil) 45%, var(--stationery-deep))'
/**
 * The band's outline pulled `dx` to the side at height `gy`. It bows out from the top and the bottom toward that point and
 * rounds over it, `u(2 - u)` of the way there at `u` of each run, so the pull makes a soft curve rather than a corner.
 */
export function elasticPath(dx: number, gy: number) {
  const STEPS = 24
  const ys = Array.from({ length: STEPS * 2 + 1 }, (_, i) => (i <= STEPS ? (gy * i) / STEPS : gy + ((58 - gy) * (i - STEPS)) / STEPS))
  const offset = (y: number) => {
    const u = y <= gy ? y / gy : (58 - y) / (58 - gy)
    return dx * u * (2 - u)
  }
  const half = ELASTIC.width / 2
  const left = ys.map((y) => `${(ELASTIC.x - half + offset(y)).toFixed(2)} ${y.toFixed(2)}`)
  const right = ys.map((y) => `${(ELASTIC.x + half + offset(y)).toFixed(2)} ${y.toFixed(2)}`).reverse()
  return `M${left.join('L')}L${right.join('L')}Z`
}

/**
 * The bookmark ribbon worn as an elastic band over the cover, solid: a dark shade of the cover by default, or `color`. Dragged sideways it
 * stretches from the point it was taken at; let go, it springs back with a wobble that dies out.
 */
function Elastic({ color, plane, grabbable }: { color?: string; plane: RefObject<SVGGElement | null>; grabbable?: boolean }) {
  const band = useRef<SVGPathElement>(null)
  const pull = useRef({ dx: 0, gy: 29, dragging: false, frame: 0 })
  const shape = () => band.current?.setAttribute('d', elasticPath(pull.current.dx, pull.current.gy))
  const at = (e: ReactPointerEvent) => {
    const m = plane.current?.getScreenCTM()
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : null
  }
  const down = (e: ReactPointerEvent<SVGPathElement>) => {
    const p = at(e)
    if (!p) return
    e.currentTarget.setPointerCapture(e.pointerId)
    cancelAnimationFrame(pull.current.frame)
    Object.assign(pull.current, { dragging: true, gy: Math.min(54, Math.max(4, p.y)) })
  }
  const move = (e: ReactPointerEvent<SVGPathElement>) => {
    const p = pull.current.dragging && at(e)
    if (!p) return
    // The further it is pulled, the harder it pulls back: the stretch eases toward its reach and never passes it.
    pull.current.dx = ELASTIC.reach * Math.tanh((p.x - ELASTIC.x) / ELASTIC.reach)
    shape()
  }
  const up = () => {
    const s = pull.current
    if (!s.dragging) return
    s.dragging = false
    const [from, start] = [s.dx, performance.now()]
    const step = () => {
      const t = (performance.now() - start) / 1000
      s.dx = reducedMotion() ? 0 : from * Math.exp(-t * 4.5) * Math.cos(t * 24)
      shape()
      if (Math.abs(from) * Math.exp(-t * 4.5) > 0.03) s.frame = requestAnimationFrame(step)
      else {
        s.dx = 0
        shape()
      }
    }
    step()
  }
  useEffect(() => () => cancelAnimationFrame(pull.current.frame), [])
  return (
    <>
      <path
        ref={band}
        d={elasticPath(0, 29)}
        // Solid, never see-through: pulled over the pages and the tabs, it must cover them as cloth would.
        style={{
          fill: color ?? ELASTIC_DARK,
          stroke: 'var(--stationery-deep)',
          strokeOpacity: 0.25,
          strokeWidth: 0.3,
        }}
      />
      {grabbable && (
        <path
          className={iso.grab}
          data-poke=""
          d={`M${ELASTIC.x - 3} 0H${ELASTIC.x + 3}V58H${ELASTIC.x - 3}Z`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        />
      )}
    </>
  )
}
/** A white edge that follows each emoji's own outline, and a soft shadow on the cover: a die-cut sticker. */
/** A sticker's size on the cover, in its units. The drawing is Twemoji's 36 by 36 box scaled to it. */
const STICKER_SIZE = 8

/** The bookplate inside the front cover: a printed line, and the pupil's name signed over a rule, in the cover's ink. */
function Bookplate({ pupilName }: { pupilName: string }) {
  const size = Math.min(6.5, 30 / Math.max(1, pupilName.length * 0.45))
  // The name sits on the rule, as a hand signs on a line: its baseline is the rule, tilted a little about its middle.
  const rule = 19
  return (
    <>
      <text x="21" y="11" textAnchor="middle" style={{ font: `600 2.3px var(--font)`, ...SHADE(0.58) }}>
        {useText({ pt: 'Nome do pupilo', en: 'Pupil name' })}
      </text>
      <path
        d={`M7 ${rule}H35`}
        vectorEffect="non-scaling-stroke"
        style={{ fill: 'none', stroke: 'var(--stationery-deep)', strokeOpacity: 0.45, strokeWidth: 1, strokeLinecap: 'round' }}
      />
      <text x="21" y={rule - 0.3} textAnchor="middle" transform={`rotate(-2 21 ${rule})`} style={{ font: `${size}px cursive`, ...SHADE(0.78) }}>
        {pupilName}
      </text>
    </>
  )
}

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

let pixel: CanvasRenderingContext2D | null = null
/** Any CSS colour as `rgb(...)`: computed colours may come back as oklch, which three.js cannot read. */
function toRgb(css: string) {
  pixel ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  if (!pixel) return css
  pixel.clearRect(0, 0, 1, 1)
  pixel.fillStyle = css
  pixel.fillRect(0, 0, 1, 1)
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data
  return `rgb(${r}, ${g}, ${b})`
}

/**
 * The live pupil as `DrawnPupil` draws it, with the notebook's body drawn in 3D so the front cover can open: `open` is
 * the cover's angle in radians, 0 closed, eased toward on change. The face, band and seals stay SVG, laid on the cover's
 * plane, and hide when the cover turns its outer face away. Same handle and behaviour as `DrawnPupil`.
 */
export function IsoPupil({
  color,
  sections,
  ref,
  className,
  asleep,
  seals = NONE,
  worn = BARE,
  open = 0,
  pupilName = '',
  stickerPlaces = [],
  elastic,
  onUnavailable,
  pokable,
}: {
  color: string
  sections: Sections
  ref?: Ref<PupilHandle>
  className?: string
  asleep?: boolean
  seals?: Seal[]
  worn?: Worn
  open?: number
  /** The name signed inside the front cover, seen once it opens. */
  pupilName?: string
  /** Where each sticker sits on the cover, in its 42 by 58 units, by its place in `worn.stickers`; unset uses the slot. */
  stickerPlaces?: ({ x: number; y: number } | undefined)[]
  /** The colour of the bookmark ribbon's elastic band; unset, the band darkens the cover. */
  elastic?: string
  /** The eyes take a poke and the ribbon's elastic a pull; for the lesson's big pupil only. */
  onUnavailable: (failed: true) => void
  pokable?: boolean
}) {
  const [{ theme, contrast, motion: motionPreference }] = usePreferences()
  const body = useRef<HTMLDivElement>(null)
  const face = useRef<SVGGElement>(null)
  const held = useRef<SVGGElement>(null)
  const cover = useRef<SVGGElement>(null)
  const front = useRef<SVGGElement>(null)
  const inside = useRef<SVGGElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const book = useRef<{ body: IsoBody; outward: 1 | -1 } | null>(null)
  const angle = useRef({ now: open, frame: 0 })
  const wearing = useRef(worn)
  wearing.current = worn
  const queue = useRef<ReturnType<typeof setTimeout>[]>([])
  const failures = useRef(0)
  const state = useRef({
    shown: { ...NEUTRAL },
    expression: 'attentive' as Expression,
    awake: !asleep,
    wokeAt: 0,
    blinkUntil: 0,
    frame: 0,
    rest: 0,
    look: { x: 0, y: 0 },
    /** Where the eyes are heading; `look` eases toward it, so they trail the pointer a little. */
    aim: { x: 0, y: 0 },
    ticked: 0,
    talking: false,
    thought: null as Thought | null,
    /** Set while the app points the eyes somewhere; until then they follow the pointer. */
    held: false,
    /** The eye poked, held shut while pressed and for at least WINK_MS; `shut` eases from 0 open to 1 closed. */
    wink: null as { side: -1 | 1; held: boolean; until: number } | null,
    winkShut: 0,
    /** The flush last painted on the body. */
    flushed: 0,
    pokes: [] as number[],
    /** The face to go back to once a poke has passed. */
    calm: 'attentive' as Expression,
  })

  /** A poke in one eye: it winks that eye and looks annoyed, and several pokes in a row make it angry, with a hop. */
  const poke = (side: -1 | 1) => {
    const s = state.current
    if (!s.awake) return
    const now = performance.now()
    if (s.expression !== 'annoyed' && s.expression !== 'angry') s.calm = s.expression
    s.pokes = [...s.pokes.filter((at) => now - at < POKE_WINDOW), now]
    s.wink = { side, held: true, until: now + WINK_MS }
    clearTimeout(s.rest)
    s.expression = pokedFace(s.pokes, now)
    if (s.expression === 'angry') move('hop')
    draw()
  }

  const release = () => {
    const s = state.current
    if (!s.wink?.held) return
    s.wink.held = false
    clearTimeout(s.rest)
    s.rest = window.setTimeout(
      () => {
        s.expression = s.calm
        draw()
      },
      SETTLE_MS[s.expression === 'angry' ? 'angry' : 'annoyed'],
    )
    draw()
  }

  /** Draws the body into the canvas at its size and lays the cover overlay on the cover as it stands. */
  const repaint = () => {
    const target = canvas.current
    const b = book.current
    const stage = body.current
    if (!target || !b || !stage) return
    // Fitted as the svgs' `xMidYMax meet` fits the drawing, centred and on the floor of a box of any shape, so the body
    // stays under the face rather than stretching with the box; then MARGIN round it.
    const fit = Math.min(stage.clientWidth / BOX.width, stage.clientHeight / BOX.height)
    Object.assign(target.style, {
      left: `${(stage.clientWidth - BOX.width * fit) / 2 - MARGIN * fit}px`,
      top: `${stage.clientHeight - BOX.height * fit - MARGIN * fit}px`,
      width: `${FRAME.width * fit}px`,
      height: `${FRAME.height * fit}px`,
    })
    const plane = printedPlane(b.body.group, b.body.coverPlane())
    const facing = b.outward * dot(cross(plane.u, plane.v), TOWARD_VIEWER) > 0
    for (const layer of [cover.current, front.current]) {
      layer?.setAttribute('transform', planeMatrix(plane))
      layer?.setAttribute('display', facing ? 'inline' : 'none')
    }
    inside.current?.setAttribute('transform', planeMatrix(printedPlane(b.body.group, b.body.insidePlane())))
    inside.current?.setAttribute('display', facing || !angle.current.now ? 'none' : 'inline')
    // Rendered at twice the screen's pixels and shrunk by the browser: WebGL's own antialiasing leaves stepped edges on the
    // thin faces (the spine's top, the covers' edges), and drawing at 2x smooths them like the SVG face beside it.
    const pixels = Math.min(devicePixelRatio * SUPERSAMPLE, 4)
    const scale = Math.min(target.clientWidth / FRAME.width, target.clientHeight / FRAME.height) * pixels
    const [w, h] = [Math.round(FRAME.width * scale), Math.round(FRAME.height * scale)]
    if (!w || !h) return
    if (target.width !== w || target.height !== h) [target.width, target.height] = [w, h]
    if (!paint(target, b.body)) onUnavailable(true)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: builds the body once; colour, tabs and angle are set by the effects below
  useEffect(() => {
    const element = probe.current
    if (!element) return
    const resolve = (css: string) => {
      element.style.color = ''
      element.style.color = css.replace(/var\(--(deep|card)\)/g, 'var(--stationery-$1)')
      return toRgb(getComputedStyle(element).color)
    }
    const made = createBody(resolve)
    made.setOpen(0)
    const closed = made.coverPlane()
    book.current = { body: made, outward: cross(closed.u, closed.v)[1] > 0 ? 1 : -1 }
    made.setOpen(angle.current.now)
    const observer = new ResizeObserver(repaint)
    if (body.current) observer.observe(body.current)
    // Moving the window to a screen of another density, or zooming the page, changes the pixels a canvas needs without
    // changing its size: watch the density too, or the body stays at the old resolution and looks blurred.
    let density: MediaQueryList | null = null
    const watchDensity = () => {
      density?.removeEventListener('change', onDensity)
      density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
      density.addEventListener('change', onDensity)
    }
    const onDensity = () => {
      watchDensity()
      repaint()
    }
    watchDensity()
    return () => {
      density?.removeEventListener('change', onDensity)
      observer.disconnect()
      book.current = null
      made.dispose()
    }
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: `repaint` reads refs
  useEffect(() => {
    book.current?.body.setColor(color)
    repaint()
  }, [color, theme, contrast])

  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the counts, not on the object passed each render
  useEffect(() => {
    book.current?.body.setSections(sections)
    repaint()
  }, [sections.facts, sections.guesses, sections.doubts, sections.exam])

  // biome-ignore lint/correctness/useExhaustiveDependencies: `repaint` reads refs
  useEffect(() => {
    book.current?.body.setTabShape(worn.tabs)
    repaint()
  }, [worn.tabs])

  // biome-ignore lint/correctness/useExhaustiveDependencies: `repaint` reads refs; the colour is re-read when the cover changes
  useEffect(() => {
    book.current?.body.setElastic(worn.ribbon ? (elastic ?? ELASTIC_DARK) : null)
    repaint()
  }, [worn.ribbon, elastic, color, theme, contrast])

  // biome-ignore lint/correctness/useExhaustiveDependencies: `repaint` reads refs
  useEffect(() => {
    book.current?.body.setHat(worn.hat)
    repaint()
    if (!worn.hat || reducedMotion()) return
    // The hat's soft top sways with the breath, a beat behind it, as cloth that settles after the body moves: the same
    // 3.6 s as the breath in IsoPupil.module.css, at 30 frames a second, and still under reduced motion.
    let frame = 0
    let last = 0
    const sway = (now: number) => {
      frame = requestAnimationFrame(sway)
      if (now - last < 33 || document.hidden) return
      last = now
      const amount = reducedMotion() ? 0 : Math.sin(((now / 1000 - 0.35) / BREATH) * Math.PI * 2) * 0.55
      book.current?.body.swayHat(amount)
      repaint()
    }
    frame = requestAnimationFrame(sway)
    return () => cancelAnimationFrame(frame)
  }, [worn.hat, theme, contrast, motionPreference])

  // biome-ignore lint/correctness/useExhaustiveDependencies: eases from where the cover stands now; `repaint` reads refs
  useEffect(() => {
    const a = angle.current
    const set = (to: number) => {
      a.now = to
      book.current?.body.setOpen(to)
      repaint()
    }
    cancelAnimationFrame(a.frame)
    if (reducedMotion() || a.now === open) {
      set(open)
      return
    }
    const [from, start] = [a.now, performance.now()]
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / OPEN_MS)
      // Ease out as the cover reaches its stop.
      set(from + (open - from) * (1 - (1 - t) ** 5))
      if (t < 1) a.frame = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(a.frame)
  }, [open])

  /** Where a point on the page sits from the pupil's middle, in -1..1, scaled by `reach`. */
  const toward = (point: { x: number; y: number }, reach: number) => {
    const box = body.current?.getBoundingClientRect()
    if (!box?.width) return { x: 0, y: 0 }
    return { x: Math.tanh(((point.x - box.left) / box.width - 0.5) * 2) * reach, y: Math.tanh(((point.y - box.top) / box.height - 0.4) * 2) * reach }
  }

  const move = (name: keyof typeof MOTIONS) => {
    if (reducedMotion()) return
    body.current?.animate(MOTIONS[name].frames, { duration: MOTIONS[name].duration, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
  }

  const draw = () => {
    const s = state.current
    cancelAnimationFrame(s.frame)
    const tick = () => {
      const now = performance.now()
      // The eyes glide toward where they aim: each frame closes part of the gap, by the time since the last frame.
      const dt = s.ticked ? Math.min(0.05, (now - s.ticked) / 1000) : 1 / 60
      s.ticked = now
      const glide = reducedMotion() ? 1 : 1 - Math.exp(-dt / LOOK_LAG)
      s.look = { x: s.look.x + (s.aim.x - s.look.x) * glide, y: s.look.y + (s.aim.y - s.look.y) * glide }
      const gliding = Math.abs(s.aim.x - s.look.x) + Math.abs(s.aim.y - s.look.y) > 0.002
      const still = reducedMotion()
      easeFace(s.shown, s.expression, still ? 1 : 0.16)
      const waking = s.wokeAt ? Math.max(0, 1 - (now - s.wokeAt) / (WAKE_SECONDS * 1000)) : 0
      if (s.wokeAt && !waking) s.wokeAt = 0
      const blinking = !still && now < s.blinkUntil
      const lid = blinking ? 1 : waking
      const t = still ? 0 : now / 1000
      if (s.wink) {
        const shut = s.wink.held || now < s.wink.until ? 1 : 0
        s.winkShut += (shut - s.winkShut) * (still ? 1 : 0.45)
        if (!shut && s.winkShut < 0.02) [s.wink, s.winkShut] = [null, 0]
      }
      const wink = s.wink ? { side: s.wink.side, shut: s.winkShut } : undefined
      const motion = { look: s.look, talk: s.talking && !still ? chatter(t) : 0, t, wink }
      // The flush belongs to the body, which reddens from the top down; the face layer draws none.
      const flush = s.awake ? s.shown.flush : 0
      if (book.current && Math.abs(flush - s.flushed) > 0.004) {
        s.flushed = flush
        book.current.body.setFlush(flush)
        repaint()
      }
      // The hat is the body's, modelled in 3D: the cover's drawn hat stays off.
      if (face.current) face.current.innerHTML = coverMarkup(NONE, s.awake ? { ...s.shown, flush: 0 } : null, lid, { ...wearing.current, hat: false }, motion)
      if (held.current) held.current.innerHTML = s.awake ? calculatorMarkup(s.shown.calculator) + thoughtMarkup(s.thought, t) : ''
      const target = { ...NEUTRAL, ...EXPRESSIONS[s.expression] }
      const moving = (Object.keys(NEUTRAL) as (keyof typeof NEUTRAL)[]).some((k) => Math.abs(target[k] - s.shown[k]) > 0.01)
      const alive = !still && s.awake && (s.talking || ['sum', 'question', 'doubt'].includes(s.thought ?? '') || ALIVE.some((k) => s.shown[k] > 0.02))
      if (gliding || moving || alive || s.wokeAt || blinking || s.wink) s.frame = requestAnimationFrame(tick)
    }
    tick()
  }

  const react = (event: PupilEvent) => {
    const s = state.current
    const reaction = REACTIONS[event]
    clearTimeout(s.rest)
    s.expression = reaction.expression
    s.thought = reaction.thought ?? null
    if (reaction.wake) {
      s.awake = true
      s.wokeAt = reducedMotion() ? 0 : performance.now()
      queue.current.push(setTimeout(() => move('hop'), WAKE_SECONDS * 1000))
    }
    if (reaction.entrance) move('arrive')
    else if (reaction.hop) move('hop')
    else if (MOTION_OF[reaction.expression]) move(MOTION_OF[reaction.expression] as keyof typeof MOTIONS)
    if (reaction.hold)
      s.rest = window.setTimeout(() => {
        s.expression = 'attentive'
        if (reaction.entrance) move('hop')
        draw()
      }, reaction.hold)
    draw()
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: draws the first face once and starts blinking; later changes go through `play`
  useEffect(() => {
    const s = state.current
    const pending = queue.current
    draw()
    const blink = window.setInterval(() => {
      if (!s.awake || document.hidden || reducedMotion()) return
      s.blinkUntil = performance.now() + BLINK_MS
      draw()
    }, 4200)
    return () => {
      clearInterval(blink)
      clearTimeout(s.rest)
      cancelAnimationFrame(s.frame)
      for (const timer of pending) clearTimeout(timer)
    }
  }, [])

  useImperativeHandle(ref, () => ({
    play(events) {
      for (const timer of queue.current) clearTimeout(timer)
      queue.current.length = 0
      let at = 0
      for (const event of events) {
        queue.current.push(
          setTimeout(() => {
            const [shown, inRow] = afterFailures(event, failures.current)
            failures.current = inRow
            react(shown)
          }, at),
        )
        at += REACTIONS[event].hold ?? 0
      }
    },
    look(point) {
      state.current.held = Boolean(point)
      state.current.aim = point ? toward(point, 1) : { x: 0, y: 0 }
      draw()
    },
    talk(on) {
      state.current.talking = on
      draw()
    },
    think(thought) {
      state.current.thought = thought
      draw()
    },
  }))

  // biome-ignore lint/correctness/useExhaustiveDependencies: the gesture reads the live scene and expression through refs
  useEffect(() => {
    const stage = body.current
    const model = book.current?.body
    if (!pokable || !stage || !model) return
    let drag: PointerEvent | undefined
    let speed = 0,
      yaw = 0,
      tilt = 0,
      last = 0,
      distance = 0,
      frame = 0
    const turn = (delta: number, time: number) => {
      distance = distance * 0.985 ** (Math.max(0, time - last) * 0.06) + Math.abs(delta)
      last = time
      yaw -= delta
      orient(model.group, yaw, tilt)
      repaint()
      const s = state.current
      if (distance > DIZZY_WHIRL && !reducedMotion()) {
        distance = 0
        if (!['dizzy', 'annoyed', 'angry'].includes(s.expression)) s.calm = s.expression
        s.expression = 'dizzy'
        clearTimeout(s.rest)
        s.rest = window.setTimeout(() => {
          s.expression = s.calm
          draw()
        }, 2600)
        draw()
      }
    }
    const step = (time: number) => {
      if (reducedMotion() || document.hidden) return
      const next = coast(speed, Math.max(0, time - last))
      speed = next.speed
      turn(next.delta, time)
      if (Math.abs(speed) > 0.001) frame = requestAnimationFrame(step)
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || (e.target instanceof Element && e.target.closest('[data-poke]'))) return
      cancelAnimationFrame(frame)
      speed = 0
      drag = e
      stage?.setPointerCapture(e.pointerId)
    }
    function move(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.pointerId) return
      const delta = (e.clientX - drag.clientX) * 0.01
      tilt = Math.max(-0.5, Math.min(0.5, tilt + (e.clientY - drag.clientY) * 0.006))
      speed = delta / Math.max(0.25, (e.timeStamp - drag.timeStamp) * 0.06)
      drag = e
      turn(delta, e.timeStamp)
    }
    function up(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.pointerId) return
      if (e.type === 'pointerup' && e.timeStamp - drag.timeStamp < 80 && Math.abs(speed) > 0.001) {
        last = performance.now()
        frame = requestAnimationFrame(step)
      }
      drag = undefined
    }
    function reset() {
      cancelAnimationFrame(frame)
      yaw = tilt = speed = distance = 0
      turn(0, performance.now())
    }
    stage.addEventListener('pointerdown', down)
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerup', up)
    stage.addEventListener('lostpointercapture', up)
    stage.addEventListener('dblclick', reset)
    return () => {
      cancelAnimationFrame(frame)
      stage.removeEventListener('pointerdown', down)
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerup', up)
      stage.removeEventListener('lostpointercapture', up)
      stage.removeEventListener('dblclick', reset)
    }
  }, [pokable])

  // biome-ignore lint/correctness/useExhaustiveDependencies: listens once; `draw` and `toward` read refs
  useEffect(() => {
    const follow = (e: PointerEvent) => {
      const s = state.current
      if (s.held || !s.awake || reducedMotion()) return
      s.aim = toward({ x: e.clientX, y: e.clientY }, FOLLOW)
      draw()
    }
    window.addEventListener('pointermove', follow, { passive: true })
    // The poke ends wherever the pointer is let go, on the eye or off it.
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: redraws with what the pupil wears; `draw` reads it from a ref
  useEffect(() => draw(), [worn])

  return (
    <div className={className} aria-hidden="true">
      <div
        ref={body}
        data-turnable={pokable || undefined}
        className={`${stationery.figure} ${styles.pupil} ${iso.stage}`}
        style={{ '--pupil': color, '--breath': `${BREATH}s` } as CSSProperties}
        data-asleep={!state.current.awake || undefined}
      >
        <span ref={probe} hidden />
        <svg viewBox="0 0 128 172" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text */}
          <g dangerouslySetInnerHTML={{ __html: HALO }} />
        </svg>
        {/* The body and what is printed on its cover breathe as one layer. */}
        <div className={iso.layer}>
          <canvas ref={canvas} />
          <svg viewBox="0 0 128 172" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <g ref={inside} display="none">
              <Bookplate pupilName={pupilName} />
            </g>
            <g ref={cover} transform={LIVE.plane}>
              {worn.leather && (
                <rect
                  x="1"
                  y="1"
                  width="40"
                  height="56"
                  rx="1"
                  fill="none"
                  stroke="var(--stationery-deep)"
                  strokeOpacity=".38"
                  strokeWidth=".35"
                  strokeDasharray=".8 .5"
                />
              )}
              {BAND}
              {worn.stickers.slice(0, STICKER_SLOTS.length).map((emoji, i) => {
                const slot = { ...STICKER_SLOTS[i], ...stickerPlaces[i] }
                // Vector art, so it stays sharp at any size. Under it, the same shapes with a thick white stroke make the
                // die-cut edge that follows the emoji's outline, and a dark copy below that its shadow on the cover.
                const art = { __html: TWEMOJI[emoji] ?? '' }
                return (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a sticker is its place on the cover; the same emoji may sit twice
                  <g key={i} transform={`translate(${slot.x} ${slot.y}) rotate(${slot.turn}) scale(${STICKER_SIZE / 36}) translate(-18 -18)`}>
                    {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Twemoji shapes checked by scripts/stickers.mjs, no user text */}
                    <g className={iso.stickerShadow} transform="translate(0.9 1.8)" dangerouslySetInnerHTML={art} />
                    {/* biome-ignore lint/security/noDangerouslySetInnerHtml: as above */}
                    <g className={iso.stickerEdge} dangerouslySetInnerHTML={art} />
                    {/* biome-ignore lint/security/noDangerouslySetInnerHtml: as above */}
                    <g dangerouslySetInnerHTML={art} />
                  </g>
                )
              })}
              {/* biome-ignore lint/security/noDangerouslySetInnerHtml: drawn from the achievement glyphs, no user text */}
              <g dangerouslySetInnerHTML={{ __html: sealsMarkup(seals) }} />
              {worn.ribbon && <Elastic color={elastic} plane={cover} grabbable={pokable} />}
            </g>
          </svg>
        </div>
        {/* The face stands off the cover on a layer of its own, so it can move apart from the body. */}
        <div className={`${iso.layer} ${iso.face}`}>
          <svg viewBox="0 0 128 172" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <g ref={front} transform={LIVE.plane}>
              <g ref={face} />
              {pokable &&
                ([-1, 1] as const).map((side) => (
                  <circle
                    key={side}
                    className={iso.eye}
                    data-poke=""
                    cx={EYES[side < 0 ? 0 : 1]}
                    cy={EYE_Y}
                    r={EYE_HIT}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      poke(side)
                    }}
                  />
                ))}
            </g>
            <g ref={held} />
          </svg>
        </div>
      </div>
    </div>
  )
}
