import * as THREE from 'three'
import { BARE, type TabShape, type Worn } from '../../../lib/badges'
import type { PupilEvent } from '../../../lib/core/events'
import { reducedMotion } from '../../../lib/preferences'
import {
  ARRIVAL_SECONDS,
  arrival,
  BLINK_SECONDS,
  blink,
  bounce,
  chatter,
  DIZZY_WHIRL,
  type Expression,
  EYE_BOUNCE_SECONDS,
  EYES,
  type EyeShape,
  eased,
  easeFace,
  type Face,
  HOP_SECONDS,
  hop,
  NEUTRAL,
  POKE_WINDOW,
  pageThickness,
  pokedFace,
  REACTIONS,
  SECTIONS,
  type Sections,
  tabLength,
  towards,
} from './reactions'

const INK = '#1b1c24'
const PAPER = '#f6f6f9'
const STEEL = '#a7adb8'
const PATCH = '#2b2d3a'
const PATCH_LIGHT = '#3c3f52'
const WIDTH = 1.86
const HEIGHT = 2.62
const COVER = 0.05
const FLOOR = -HEIGHT / 2
const SIZE = 0.6
const TAB = 0.5
const FACE = 1.84
/** The face sits a little right of the cover's middle, clear of the groove. */
const FACE_X = 0.06
const LEFT_EYE = [142, 246] as const
const RIGHT_EYE = [370, 246] as const
/** How far toward the middle a shaped eye sits from the plain eye's place, and its size. */
const SHAPES = { heart: { inward: 20, size: 77.7 }, star: { inward: 5.5, size: 58 }, swirl: { inward: 0, size: 58 } }
/** The star as the owner drew it, around its centre, with rounded tips. */
const STAR_OUTLINE =
  'M-4.6 -61.2C-2.8 -65.1 2.8 -65.1 4.5 -61.2L18.5 -30.6C19.2 -29 20.8 -27.9 22.5 -27.7L55.9 -23.9C60.2 -23.4 61.9 -18.1 58.8 -15.2L33.9 7.5C32.6 8.7 32 10.5 32.4 12.2L39.1 45.2C40 49.4 35.5 52.7 31.8 50.6L2.5 34C0.9 33.1 -0.9 33.1 -2.5 34L-31.8 50.6C-35.5 52.7 -40 49.4 -39.1 45.2L-32.4 12.2C-32 10.5 -32.6 8.7 -33.9 7.5L-58.7 -15.2C-61.9 -18.1 -60.2 -23.4 -55.9 -23.9L-22.5 -27.7C-20.7 -27.9 -19.2 -29 -18.5 -30.6L-4.6 -61.2Z'
const MOUTH = [256, 346] as const
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
/** Where each sticker sits on the back cover, in the pixels of its 512 by 720 drawing, and how far it is turned. */
const STICKER_SPOTS = [
  [170, 190, -0.2],
  [340, 360, 0.16],
  [200, 540, -0.08],
] as const
/** Seconds between two puffs of a whistle: the mouth puckers once per note in the speech bubble. */
const WHISTLE_BEAT = 0.8
/** How far right of the mouth's corner, on the face drawing's 512 px, the whistle's bubble points its tail. */
const SPEECH_GAP = 200
/** Seconds of one breath through the mouth while asleep. */
const SLEEP_BREATH = 3

/**
 * A face set from outside: how open the eyes are, from 0 to 1, where they look, in -1..1, the numbers that draw it, the
 * expression they are easing toward and the time in seconds, which moves the whistle and the sleeping breath.
 */
export type Pose = { lid: number; x: number; y: number; face: Face; expression: Expression; t: number }

export type PupilScene = {
  setColor(color: string): void
  setSections(next: Partial<Sections>): void
  /** The accessories the pupil earned and wears. */
  setAccessories(worn: Worn): void
  react(event: PupilEvent): void
  /** Renders one frame and returns it as an image. Only for scenes created with `animate: false`. */
  capture(): string
  /**
   * Renders one frame turned `turn` radians from the usual pose and returns the canvas, to copy at once. With a `pose` the
   * face is set from it and the body stays still, and the place of the mouth is kept on `host` while it whistles or
   * sleeps. Only for scenes created with `animate: false`.
   */
  render(turn?: number, pose?: Pose, host?: HTMLElement | null): HTMLCanvasElement
  /** Looks at a point on the page, in client coordinates, over the mouse; `null` goes back to following the mouse. */
  look(point: { x: number; y: number } | null): void
  /** Moves the mouth as if talking, while `on`. */
  talk(on: boolean): void
  dispose(): void
}

type Options = { color: string; sections?: Partial<Sections>; accessories?: Worn; animate?: boolean; size?: { width: number; height: number } }

const canvas = (width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const context = c.getContext('2d')
  if (!context) throw new Error('2D canvas unavailable')
  return [c, context]
}

function slab(width: number, height: number, depth: number, radius: number, bevel: number) {
  const w = width / 2 - bevel
  const h = height / 2 - bevel
  const r = Math.max(radius - bevel, 0.001)
  const shape = new THREE.Shape()
  shape.moveTo(-w + r, -h)
  shape.lineTo(w - r, -h)
  shape.quadraticCurveTo(w, -h, w, -h + r)
  shape.lineTo(w, h - r)
  shape.quadraticCurveTo(w, h, w - r, h)
  shape.lineTo(-w + r, h)
  shape.quadraticCurveTo(-w, h, -w, h - r)
  shape.lineTo(-w, -h + r)
  shape.quadraticCurveTo(-w, -h, -w + r, -h)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 6,
    curveSegments: 12,
  })
  geometry.center()
  return geometry
}

/** One side tab, `TAB` long, with its outer end cut in the given shape. Its length is its x scale, so the cut scales with it. */
function tabShape(kind: TabShape) {
  if (kind === 'flag') return slab(TAB, 0.28, 0.018, 0.05, 0.005)
  const w = TAB / 2
  const h = 0.14
  const cut = 0.12
  const shape = new THREE.Shape()
  shape.moveTo(-w, -h)
  if (kind === 'round') {
    shape.lineTo(w - h, -h)
    shape.absarc(w - h, 0, h, -Math.PI / 2, Math.PI / 2, false)
  } else {
    shape.lineTo(kind === 'point' ? w - cut : w, -h)
    shape.lineTo(kind === 'point' ? w : w - cut, 0)
    shape.lineTo(kind === 'point' ? w - cut : w, h)
  }
  shape.lineTo(-w, h)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 6 })
  geometry.center()
  return geometry
}

/**
 * The cloth of a floppy hat: rings that shrink along a curve, so the body rises from a round base 1 wide, leans
 * over and droops to the side. The curve lies flat, so each ring is drawn across it and through the depth.
 */
function hatCloth(from: THREE.Vector2, bend: THREE.Vector2, tip: THREE.Vector2) {
  const curve = new THREE.QuadraticBezierCurve(from, bend, tip)
  const RINGS = 26
  const AROUND = 24
  const positions: number[] = []
  const index: number[] = []
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS
    const at = curve.getPoint(t)
    const along = curve.getTangent(t)
    const radius = 0.5 * (1 - t) ** 1.5 + 0.02
    for (let j = 0; j < AROUND; j++) {
      const a = (j / AROUND) * Math.PI * 2
      positions.push(at.x + along.y * Math.cos(a) * radius, at.y - along.x * Math.cos(a) * radius, Math.sin(a) * radius)
      if (i === RINGS) continue
      const here = i * AROUND + j
      const next = i * AROUND + ((j + 1) % AROUND)
      index.push(here, here + AROUND, next, next, here + AROUND, next + AROUND)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/**
 * The pupil character: a 3D notebook with a face on its cover, drawn into `container`.
 * The app reports events with `react`; the character picks the expression. It holds no knowledge.
 */
export function createPupilScene(container: HTMLElement, options: Options): PupilScene {
  const animate = options.animate ?? true
  let still = !animate || reducedMotion()
  let visible = false
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !animate })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc3c6d6, 0.86 * Math.PI))
  const key = new THREE.DirectionalLight(0xffffff, 0.34 * Math.PI)
  key.position.set(-3.5, 6, 6)
  scene.add(key)

  const matte = (color: string, roughness: number) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness, metalness: 0 })
  const notebook = new THREE.Group()
  scene.add(notebook)

  // The grain, the pressed groove and the leather are one bump map, so all of them follow the cover colour.
  function pressed(leather: boolean) {
    const [relief, rc] = canvas(512, 720)
    const grain = rc.createImageData(512, 720)
    for (let i = 0; i < grain.data.length; i += 4) {
      const v = 125 + Math.random() * 6
      grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v
      grain.data[i + 3] = 255
    }
    rc.putImageData(grain, 0, 0)
    if (leather) {
      // Leather is creases between pebbles, and a row of stitches pressed along the edge.
      // Soft and shallow: leather should read at a second look, not shout over the face.
      // The creases are drawn apart and laid down blurred in one pass: a blur on each stroke would stall the page.
      const [creases, cc] = canvas(512, 720)
      cc.strokeStyle = 'rgba(70,70,70,.24)'
      cc.lineWidth = 2
      for (let i = 0; i < 1100; i++) {
        cc.beginPath()
        cc.ellipse(Math.random() * 512, Math.random() * 720, 7 + Math.random() * 9, 5 + Math.random() * 7, Math.random() * 3, 0, 7)
        cc.stroke()
      }
      rc.filter = 'blur(1.2px)'
      rc.drawImage(creases, 0, 0)
      rc.filter = 'none'
      rc.strokeStyle = 'rgb(92,92,92)'
      rc.lineWidth = 3
      rc.lineCap = 'round'
      rc.setLineDash([10, 11])
      rc.beginPath()
      rc.roundRect(100, 24, 388, 672, 22)
      rc.stroke()
      rc.setLineDash([])
    }
    const groove = rc.createLinearGradient(40, 0, 76, 0)
    for (const [at, v] of [
      [0, 128],
      [0.22, 150],
      [0.5, 46],
      [0.78, 150],
      [1, 128],
    ])
      groove.addColorStop(at, `rgb(${v},${v},${v})`)
    rc.fillStyle = groove
    rc.fillRect(40, 0, 36, 720)
    return new THREE.CanvasTexture(relief)
  }
  // Each relief is drawn once: its grain is random, and a still must look the same every time it is drawn.
  const plain = pressed(false)
  let leather: THREE.CanvasTexture | undefined
  const coverMaterial = new THREE.MeshStandardMaterial({ roughness: 0.66, bumpMap: plain, bumpScale: 0.32 })
  const wrap = (geometry: THREE.ExtrudeGeometry) => {
    const position = geometry.attributes.position
    const uv = geometry.attributes.uv
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / WIDTH + 0.5, position.getY(i) / HEIGHT + 0.5)
    return geometry
  }
  const front = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), coverMaterial)
  const back = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), coverMaterial)

  const [stripes, sc] = canvas(4, 16)
  sc.fillStyle = PAPER
  sc.fillRect(0, 0, 4, 16)
  sc.fillStyle = '#b3b6c6'
  sc.fillRect(0, 0, 4, 4)
  const paper = new THREE.CanvasTexture(stripes)
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping
  const pages = new THREE.Mesh(slab(WIDTH - 0.1, HEIGHT - 0.1, 1, 0.06, 0.005), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.95 }))
  pages.position.x = 0.03
  const spineMaterial = new THREE.MeshStandardMaterial({ roughness: 0.66 })
  const spine = new THREE.Mesh(slab(0.1, HEIGHT, 1, 0.04, 0.012), spineMaterial)
  spine.position.x = -WIDTH / 2 + 0.05
  notebook.add(front, back, pages, spine)

  const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const HEART = [token('--pupil-red'), token('--pupil-pink')]
  const STAR = [token('--pupil-yellow'), token('--pupil-orange')]
  const TEAR = token('--section-facts')
  let cover = ''
  const star = new Path2D(STAR_OUTLINE)
  // The stickers are paper stuck on the back cover, so they keep their own colours.
  const [stickerCanvas, kc] = canvas(512, 720)
  const stickerTexture = new THREE.CanvasTexture(stickerCanvas)
  stickerTexture.colorSpace = THREE.SRGBColorSpace
  const stickers = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH, HEIGHT),
    new THREE.MeshBasicMaterial({ map: stickerTexture, transparent: true, depthWrite: false }),
  )
  stickers.rotation.y = Math.PI
  // The ribbon runs the whole height of the front cover near its right edge, where a notebook's band sits, in a
  // darker shade of the cover.
  const band = new THREE.Shape()
  band.moveTo(-0.075, -HEIGHT / 2 + 0.012)
  band.lineTo(0.075, -HEIGHT / 2 + 0.012)
  band.lineTo(0.075, HEIGHT / 2 - 0.012)
  band.lineTo(-0.075, HEIGHT / 2 - 0.012)
  band.closePath()
  const ribbonMaterial = new THREE.MeshStandardMaterial({ roughness: 0.8 })
  const ribbon = new THREE.Mesh(new THREE.ShapeGeometry(band), ribbonMaterial)
  ribbon.position.x = WIDTH / 2 - 0.2

  // The hat is cloth, not cover: red with a white brim and a white ball. Its brim sits straight on the top edge, and
  // its body leans over and droops to one side, where the ball hangs.
  const cloth = matte(token('--pupil-red'), 0.95)
  cloth.side = THREE.DoubleSide
  const wool = matte(PAPER, 1)
  const brim = new THREE.Mesh(slab(1.4, 0.27, 1, 0.135, 0.05), wool)
  const tip = new THREE.Vector2(0.62, 0.2)
  const cone = new THREE.Mesh(hatCloth(new THREE.Vector2(-0.06, 0.06), new THREE.Vector2(0.06, 0.52), tip), cloth)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), wool)
  ball.position.set(tip.x, tip.y, 0)
  const hat = new THREE.Group()
  hat.add(brim, cone, ball)
  hat.position.y = HEIGHT / 2 - 0.05
  notebook.add(stickers, ribbon, hat)
  let worn = BARE

  const counts: Sections = { facts: 0, guesses: 0, doubts: 0, exam: null }
  const tabs = SECTIONS.map((section, i) => {
    const color = token(`--section-${section.key}`)
    const tab = new THREE.Mesh(tabShape('flag'), matte(color, 0.9))
    tab.position.y = 0.82 - i * 0.4
    tab.scale.x = 0.001
    notebook.add(tab)
    return tab
  })

  const [faceCanvas, ink] = canvas(512, 512)
  const faceTexture = new THREE.CanvasTexture(faceCanvas)
  faceTexture.colorSpace = THREE.SRGBColorSpace
  faceTexture.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const face = new THREE.Mesh(new THREE.PlaneGeometry(FACE, FACE), new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false }))
  face.position.x = FACE_X
  face.renderOrder = 1
  notebook.add(face)

  // Anger flushes the top of the cover: a dark red that fades out by the middle, on a plane just over the front cover and under the face.
  const [heatCanvas, hc] = canvas(256, 360)
  const red = new THREE.Color(token('--pupil-red')).lerp(new THREE.Color(INK), 0.25).convertLinearToSRGB()
  const heat = hc.createLinearGradient(0, 0, 0, 360)
  for (const [at, alpha] of [
    [0, 0.9],
    [0.5, 0],
  ])
    heat.addColorStop(at, `rgba(${Math.round(red.r * 255)},${Math.round(red.g * 255)},${Math.round(red.b * 255)},${alpha})`)
  hc.fillStyle = heat
  hc.beginPath()
  hc.roundRect(0, 0, 256, 360, 14)
  hc.fill()
  const heatTexture = new THREE.CanvasTexture(heatCanvas)
  heatTexture.colorSpace = THREE.SRGBColorSpace
  const flushMaterial = new THREE.MeshBasicMaterial({ map: heatTexture, transparent: true, depthWrite: false, opacity: 0 })
  const flushed = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH - 0.03, HEIGHT - 0.03), flushMaterial)
  flushed.visible = false
  notebook.add(flushed)
  let flush = 0

  const [blob, bc] = canvas(256, 256)
  const fade = bc.createRadialGradient(128, 128, 10, 128, 128, 128)
  fade.addColorStop(0, 'rgba(24,24,50,.34)')
  fade.addColorStop(0.45, 'rgba(24,24,50,.2)')
  fade.addColorStop(1, 'rgba(24,24,50,0)')
  bc.fillStyle = fade
  bc.fillRect(0, 0, 256, 256)
  // The shadow is the notebook's footprint, so it lives in a group that turns with the notebook.
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false })
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMaterial)
  shadow.rotation.x = -Math.PI / 2
  const ground = new THREE.Group()
  ground.position.y = FLOOR - 0.001
  ground.add(shadow)
  scene.add(ground)

  let expression: Expression = 'attentive'
  let eyelid = 1
  const shown = { ...NEUTRAL }
  const [eyeCanvas, ec] = canvas(220, 220)
  const gaze = { x: 0, y: 0 }
  // Pressing an eye closes it at once and annoys the pupil; it stays shut while held and opens on release.
  // A quick click still shows a full blink: the eye stays shut for at least `until`.
  let wink: { side: -1 | 1; held: boolean; until: number } | null = null
  let pokes: number[] = []
  let calm: Expression = 'attentive'
  let winkLid = 1
  // A shaped eye replaces both eyes. It bounces in from `eyeSince`; `eyeLeave` falls from 1 to 0 as it shrinks out,
  // and a new shape waits until the old one is gone.
  let eyeShape: EyeShape | null = null
  let eyeSince = 0
  let eyeLeave = 1
  let eyeSize = 0
  // Curious, the eyes look from one side to the other, as if searching: `scan` runs from -1 to 1 and rests at 0.
  let searching = 0
  // While the pupil's voice reads a reply, `speech` rises to 1 and `flap` opens and shuts the mouth.
  let talking = false
  let speech = 0
  let flap = 0
  let scan = 0

  // Each eye is an ellipse cut by a top lid, so one set of numbers morphs into another.
  function drawEye([x, y]: readonly [number, number], side: -1 | 1, color: string, drop: number) {
    const scale = (side > 0 ? shown.rightScale : 1) * Math.max(0, 1 - eyeSize) * (worn.glasses ? 0.85 : 1)
    if (scale < 0.02) return
    const w = shown.width * scale
    const h = Math.max(shown.height * scale * eyelid * (wink?.side === side ? winkLid : 1), 4)
    const lid = shown.lid + (side > 0 ? shown.rightLid : 0)
    ec.clearRect(0, 0, 220, 220)
    ec.save()
    ec.translate(110, 110)
    ec.fillStyle = color
    ec.beginPath()
    ec.ellipse(0, 0, w, h, 0, 0, 7)
    ec.fill()
    if (color === INK && shown.glint > 0.05 && h > 20) {
      ec.fillStyle = '#fff'
      ec.beginPath()
      ec.arc(-w * 0.3026 + shown.glintX + scan * 8, -h * 0.2713 + shown.glintY, w * 0.2174 * shown.glint, 0, 7)
      ec.fill()
    }
    ec.globalCompositeOperation = 'destination-out'
    ec.fillStyle = '#000'
    if (lid > 0.01) {
      ec.save()
      ec.rotate(shown.lidTilt * -side)
      ec.fillRect(-160, -h - 160, 320, 160 + lid * 2 * h)
      ec.restore()
    }
    ec.restore()
    ec.globalCompositeOperation = 'source-over'
    const ex = x + shown.eyeX + gaze.x
    const ey = y + shown.eyeY + drop + gaze.y
    ink.drawImage(eyeCanvas, ex - 110 + scan * 12, ey - 110)
    // A closed eye is an arc that fades in as the lid covers the open eye: bowing down asleep, up in joy.
    for (const [alpha, up] of [
      [shown.asleep, -1],
      [shown.happy, 1],
    ]) {
      if (alpha <= 0.01) continue
      const r = shown.width * 0.9
      ink.save()
      ink.globalAlpha = alpha
      ink.strokeStyle = color
      ink.lineWidth = 11
      ink.lineCap = 'round'
      ink.beginPath()
      const from = Math.PI * (up > 0 ? 1.2 : 0.2)
      ink.arc(ex, ey + (up > 0 ? 0.89 : -0.55) * r, r, from, from + Math.PI * 0.6)
      ink.stroke()
      ink.restore()
    }
  }
  // Shapes are drawn around 0,0 at size `r`. The heart and the star are in colour and seem to jump out of the cover: a soft
  // shadow falls under them and a lighter line inside is the light they catch. The swirl is ink, pressed like the plain eyes,
  // and never stops moving while it shows.
  function drawShaped([x, y]: readonly [number, number], side: -1 | 1, light: string | null, drop: number, t: number) {
    if (!eyeShape || eyeSize < 0.02) return
    if (eyeShape !== 'swirl' && light) return
    const fit = worn.glasses ? 0.85 : 1
    const r = SHAPES[eyeShape].size * eyeSize * fit
    const fill = ([color, other]: string[], path?: Path2D) => {
      // On a cover of its own colour a shape takes its second colour, so it still shows.
      ink.fillStyle = ink.strokeStyle = color.toLowerCase() === cover ? other : color
      ink.shadowColor = 'rgba(24,24,50,.34)'
      ink.shadowBlur = 12 * eyeSize
      ink.shadowOffsetY = 7 * eyeSize
      if (path) ink.fill(path)
      else ink.fill()
      ink.shadowColor = 'transparent'
    }
    // The light a shape catches: a lighter line inside it, in the colour and strength the owner drew.
    const shine = (color: string, draw: () => void) => {
      ink.strokeStyle = color
      ink.lineWidth = 9
      ink.beginPath()
      draw()
      ink.stroke()
    }
    ink.save()
    ink.translate(x - side * SHAPES[eyeShape].inward + shown.eyeX + gaze.x, y + shown.eyeY + drop + gaze.y)
    ink.lineCap = ink.lineJoin = 'round'
    if (eyeShape === 'heart') {
      const beat = 1 + 0.12 * Math.max(0, Math.sin(t * 9))
      ink.scale(beat, beat)
      ink.beginPath()
      ink.moveTo(0, r * 0.85)
      ink.bezierCurveTo(-r * 1.35, -r * 0.05, -r * 0.65, -r * 1.15, 0, -r * 0.42)
      ink.bezierCurveTo(r * 0.65, -r * 1.15, r * 1.35, -r * 0.05, 0, r * 0.85)
      fill(HEART)
      shine('rgba(255,131,131,.4)', () => {
        ink.moveTo(-0.525 * r, -0.482 * r)
        ink.bezierCurveTo(-0.64 * r, -0.344 * r, -0.663 * r, -0.161 * r, -0.594 * r, 0.08 * r)
      })
    } else if (eyeShape === 'star') {
      ink.rotate(Math.sin(t * 2) * 0.35 * side)
      const twinkle = eyeSize * fit * (1 + 0.1 * Math.sin(t * 7))
      ink.scale(twinkle, twinkle)
      fill(STAR, star)
      ink.lineWidth = 8
      ink.stroke(star)
      shine('rgba(255,201,131,.3)', () => {
        ink.moveTo(-27, 32.7)
        ink.lineTo(-19.9, 6.5)
        ink.lineTo(-41.4, -7.6)
      })
    } else {
      const throb = 1 + 0.08 * Math.sin(t * 5)
      ink.strokeStyle = light ?? INK
      ink.rotate(-t * 6 * side)
      ink.scale(throb, throb)
      ink.lineWidth = 10
      ink.beginPath()
      const turns = Math.PI * 5
      for (let a = 0; a <= turns; a += 0.15) ink.lineTo(Math.cos(a) * r * (a / turns), Math.sin(a) * r * (a / turns) * side)
      ink.stroke()
    }
    ink.restore()
  }
  function drawMouth(color: string, drop: number, pucker: number, breath: number) {
    const x = MOUTH[0] + shown.mouthX + gaze.x
    const y = MOUTH[1] + shown.mouthY + drop + gaze.y
    ink.save()
    if (shown.asleep > 0.01) {
      // Asleep, the mouth is a circle that grows and shrinks with each breath.
      ink.globalAlpha = shown.asleep
      ink.fillStyle = color
      ink.beginPath()
      ink.arc(x, y + 8, 16 + 10 * breath, 0, Math.PI * 2)
      ink.fill()
    }
    if (shown.round > 0.01) {
      // The mouth as an O, which widens with each note of a whistle.
      ink.globalAlpha = shown.round
      ink.fillStyle = color
      ink.beginPath()
      ink.arc(x, y + 5.65, (17 + 3 * pucker) * (1 - 0.35 * (speech - flap)), 0, Math.PI * 2)
      ink.fill()
    }
    ink.globalAlpha = 1 - Math.max(shown.asleep, shown.round)
    const width = shown.mouthWidth * (1 + 0.5 * pucker)
    const curve = shown.smile * width * 0.9
    ink.lineCap = ink.lineJoin = 'round'
    if (worn.teeth && color === INK && shown.asleep < 0.5) {
      // Two fangs hang from the line of the mouth: white, with one flat shade on the side away from the light.
      for (const side of [-1, 1]) {
        const fx = x + side * Math.max(width * 0.6, 13)
        const fy = y + curve * 0.34
        for (const [fill, from] of [
          ['#fff', -9],
          ['#d5d8e4', 1],
        ] as const) {
          ink.fillStyle = ink.strokeStyle = fill
          ink.lineWidth = 4
          ink.beginPath()
          ink.moveTo(fx + from, fy)
          ink.lineTo(fx + 9, fy)
          ink.lineTo(fx + 1, fy + 22)
          ink.closePath()
          ink.fill()
          ink.stroke()
        }
      }
    }
    ink.strokeStyle = ink.fillStyle = color
    ink.lineWidth = 11
    ink.beginPath()
    ink.moveTo(x - width, y)
    ink.quadraticCurveTo(x, y + curve, x + width, y)
    const open = shown.mouthOpen + flap * 0.6
    if (open > 0.05) {
      ink.quadraticCurveTo(x, y + curve + open * (34 + 14 * pucker), x - width, y)
      ink.closePath()
      ink.fill()
    }
    ink.stroke()
    ink.restore()
  }
  // The right brow arches up and the left stays level: the face of someone weighing a question.
  function drawBrows(color: string, drop: number) {
    const lift = 26 * shown.brow
    const at = (x: number, y: number): [number, number] => [x + gaze.x, y + drop + gaze.y]
    ink.save()
    ink.globalAlpha = Math.min(1, shown.brow)
    ink.strokeStyle = color
    ink.lineWidth = 11
    ink.lineCap = 'round'
    ink.beginPath()
    ink.moveTo(...at(LEFT_EYE[0] - 40, LEFT_EYE[1] - 78))
    ink.lineTo(...at(LEFT_EYE[0] + 36, LEFT_EYE[1] - 72))
    ink.moveTo(...at(RIGHT_EYE[0] - 40, RIGHT_EYE[1] - 70 - lift))
    ink.quadraticCurveTo(...at(RIGHT_EYE[0], RIGHT_EYE[1] - 104 - lift), ...at(RIGHT_EYE[0] + 42, RIGHT_EYE[1] - 78 - lift))
    ink.stroke()
    ink.restore()
  }
  // The tear is a light blue drop with a white glint, not ink: it is water on the cover, not part of the face.
  function drawTear() {
    const r = 15 * shown.tear
    const x = LEFT_EYE[0] + 30 + shown.eyeX + gaze.x
    const y = LEFT_EYE[1] + 74 + shown.eyeY + gaze.y
    ink.fillStyle = TEAR
    ink.beginPath()
    ink.moveTo(x, y - r * 2.2)
    ink.quadraticCurveTo(x + r * 1.1, y - r * 0.6, x + r, y)
    ink.arc(x, y, r, 0, Math.PI)
    ink.quadraticCurveTo(x - r * 1.1, y - r * 0.6, x, y - r * 2.2)
    ink.fill()
    ink.fillStyle = '#fff'
    ink.beginPath()
    ink.arc(x - r * 0.35, y - r * 0.1, r * 0.22, 0, 7)
    ink.fill()
  }
  // Worn things are flat illustration, not ink lines: a thick frame in one colour with one darker shade on its lower
  // half, a tinted lens with two slanted bands of light, and a soft shadow on the cover under it.
  const shade = (color: string) => `#${new THREE.Color(color).multiplyScalar(0.7).getHexString()}`
  const FRAMES: Record<NonNullable<Worn['glasses']>, { frame: string; lens: string; width: number }> = {
    reading: { frame: INK, lens: 'rgba(255,255,255,.2)', width: 15 },
    sun: { frame: INK, lens: 'rgba(22,23,32,.62)', width: 16 },
    heart: { frame: token('--pupil-red'), lens: 'rgba(247,111,211,.45)', width: 15 },
    cat: { frame: token('--pupil-purple'), lens: 'rgba(255,255,255,.2)', width: 15 },
    juliet: { frame: STEEL, lens: 'rgba(255,106,31,.6)', width: 16 },
  }
  // One lens of each pair, drawn around 0,0 with `side` saying which way is outwards.
  function lens(kind: NonNullable<Worn['glasses']>, side: -1 | 1) {
    ink.beginPath()
    if (kind === 'reading') ink.arc(0, 0, 78, 0, 7)
    else if (kind === 'sun') ink.roundRect(-80, -62, 160, 128, [30, 30, 62, 62])
    else if (kind === 'heart') {
      const r = 72
      ink.moveTo(0, r * 0.98)
      ink.bezierCurveTo(-r * 1.4, r * 0.1, -r * 0.7, -r * 1.05, 0, -r * 0.34)
      ink.bezierCurveTo(r * 0.7, -r * 1.05, r * 1.4, r * 0.1, 0, r * 0.98)
    } else if (kind === 'cat') {
      ink.moveTo(-side * 74, 4)
      ink.bezierCurveTo(-side * 74, -52, -side * 20, -62, side * 26, -60)
      ink.quadraticCurveTo(side * 70, -62, side * 92, -80)
      ink.bezierCurveTo(side * 98, -10, side * 70, 62, side * 6, 64)
      ink.bezierCurveTo(-side * 46, 66, -side * 74, 44, -side * 74, 4)
    } else {
      ink.moveTo(-side * 66, -50)
      ink.quadraticCurveTo(side * 20, -62, side * 84, -44)
      ink.quadraticCurveTo(side * 92, 0, side * 70, 34)
      ink.quadraticCurveTo(side * 20, 66, -side * 44, 50)
      ink.quadraticCurveTo(-side * 70, 20, -side * 66, -50)
    }
    ink.closePath()
  }
  // Glasses sit on the face and move with it. Every lens is tinted, never opaque: the eyes are how the pupil shows what it feels.
  function drawGlasses() {
    const kind = worn.glasses
    if (!kind) return
    const { frame, lens: tint, width } = FRAMES[kind]
    const y = LEFT_EYE[1]
    const sides = [
      [LEFT_EYE[0], -1],
      [RIGHT_EYE[0], 1],
    ] as const
    const bridge = () => {
      ink.beginPath()
      ink.moveTo(LEFT_EYE[0] + 74, y - 16)
      ink.quadraticCurveTo(MOUTH[0], y - 34, RIGHT_EYE[0] - 74, y - 16)
      ink.stroke()
    }
    ink.save()
    ink.translate(gaze.x, gaze.y)
    ink.lineCap = ink.lineJoin = 'round'
    ink.lineWidth = width
    // The shadow the frame casts on the cover.
    ink.strokeStyle = 'rgba(16,16,40,.16)'
    for (const [x, side] of sides) {
      ink.save()
      ink.translate(x, y + 8)
      lens(kind, side)
      ink.stroke()
      ink.restore()
    }
    for (const [x, side] of sides) {
      ink.save()
      ink.translate(x, y)
      lens(kind, side)
      ink.fillStyle = tint
      ink.fill()
      ink.save()
      ink.clip()
      ink.rotate(-0.6)
      ink.fillStyle = 'rgba(255,255,255,.42)'
      ink.fillRect(-52, -120, 20, 240)
      ink.fillRect(-22, -120, 9, 240)
      ink.restore()
      ink.strokeStyle = frame
      ink.stroke()
      // One flat shade on the lower half of the frame gives it body.
      ink.save()
      ink.beginPath()
      ink.rect(-130, 14, 260, 130)
      ink.clip()
      lens(kind, side)
      ink.strokeStyle = shade(frame)
      ink.stroke()
      ink.restore()
      // The hinge, where the arm would leave the frame.
      ink.fillStyle = frame
      ink.beginPath()
      ink.roundRect(side * 78 - 9, -30, 18, 16, 6)
      ink.fill()
      ink.restore()
    }
    ink.strokeStyle = frame
    ink.lineWidth = width - 3
    bridge()
    ink.restore()
  }
  // The patch covers the right eye whole, on a strap across the face. It is the one item that hides an eye.
  function drawPatch() {
    if (!worn.patch) return
    const [x, y] = RIGHT_EYE
    const strap = () => {
      ink.beginPath()
      ink.moveTo(-8, y - 118)
      ink.quadraticCurveTo(x - 90, y - 104, x, y - 44)
      ink.quadraticCurveTo(x + 70, y - 12, 520, y - 2)
      ink.stroke()
    }
    const cup = () => {
      ink.beginPath()
      ink.roundRect(x - 70, y - 60, 140, 132, [34, 34, 66, 66])
    }
    ink.save()
    ink.translate(gaze.x, gaze.y)
    ink.lineCap = ink.lineJoin = 'round'
    ink.translate(0, 8)
    ink.fillStyle = ink.strokeStyle = 'rgba(16,16,40,.16)'
    ink.lineWidth = 14
    strap()
    cup()
    ink.fill()
    ink.translate(0, -8)
    ink.strokeStyle = PATCH
    strap()
    cup()
    ink.fillStyle = PATCH
    ink.fill()
    // One lighter plane on the side the light comes from.
    ink.clip()
    ink.fillStyle = PATCH_LIGHT
    ink.beginPath()
    ink.ellipse(x - 34, y - 46, 74, 52, -0.5, 0, 7)
    ink.fill()
    ink.restore()
  }
  function drawFace(t: number, frames: number) {
    if (posed) Object.assign(shown, posed.face)
    else easeFace(shown, expression, still ? 1 : eased(0.22, frames))
    const clock = posed ? posed.t : still ? null : t
    const acting = posed?.expression ?? expression
    searching += ((acting === 'curious' && clock !== null ? 1 : 0) - searching) * eased(0.1, frames)
    scan = searching * Math.sin((clock ?? 0) * 2.4)
    speech += ((talking && clock !== null ? 1 : 0) - speech) * eased(0.25, frames)
    flap = speech * chatter(clock ?? 0)
    const wanted = EYES[expression] ?? null
    if (eyeShape) eyeLeave = Math.min(1, eyeLeave + (wanted === eyeShape ? 1 : -1) * (still ? 1 : 0.16 * frames))
    if (eyeShape && eyeLeave <= 0) eyeShape = null
    if (!eyeShape && wanted) {
      eyeShape = wanted
      eyeSince = t
      eyeLeave = 1
    }
    eyeSize = eyeShape ? (still ? 1 : bounce((t - eyeSince) / EYE_BOUNCE_SECONDS)) * Math.max(0, eyeLeave) : 0
    const pucker = acting === 'whistling' && clock !== null ? Math.max(0, Math.sin((clock * Math.PI * 2) / WHISTLE_BEAT)) : 0
    const breath = clock === null ? 0.5 : 0.5 + 0.5 * Math.sin((clock * Math.PI * 2) / SLEEP_BREATH)
    ink.clearRect(0, 0, 512, 512)
    // A faint light copy below the ink reads as the edge of a pressed shape.
    for (const [color, drop] of [
      ['rgba(255,255,255,.32)', 2.5],
      [INK, 0],
    ] as const) {
      drawEye(LEFT_EYE, -1, color, drop)
      drawEye(RIGHT_EYE, 1, color, drop)
      const light = color === INK ? null : color
      drawShaped(LEFT_EYE, -1, light, drop, still ? 0 : t)
      drawShaped(RIGHT_EYE, 1, light, drop, still ? 0 : t)
      drawMouth(color, drop, pucker, breath)
      if (shown.tear > 0.05 && !light) drawTear()
      if (shown.brow > 0.02) drawBrows(color, drop)
    }
    drawPatch()
    drawGlasses()
    faceTexture.needsUpdate = true
  }

  function layOut() {
    const thickness = pageThickness(counts)
    pages.scale.z = thickness
    front.position.z = thickness / 2 + COVER / 2
    back.position.z = -front.position.z
    spine.scale.z = thickness + COVER
    face.position.z = front.position.z + COVER / 2 + 0.004
    flushed.position.z = front.position.z + COVER / 2 + 0.002
    stickers.position.z = -face.position.z
    ribbon.position.z = face.position.z - 0.002
    brim.scale.z = thickness + COVER * 2 + 0.14
    cone.scale.z = thickness + COVER * 2 + 0.1
    tabs.forEach((tab, i) => {
      tab.position.z = thickness * (0.3 - i * 0.2)
    })
    paper.repeat.y = Math.max(3, Math.round(thickness * 20))
    shadow.scale.set(SIZE * (WIDTH + 0.7), SIZE * (thickness + 0.9), 1)
  }

  // Where the mouse is, relative to the pupil, in -1..1. The eyes follow it; the body only leans a little.
  const pointer = { x: 0, y: 0, active: false }
  let aim: { x: number; y: number } | null = null
  const lean = { x: 0, y: 0 }
  let spin = 0
  let tilt = 0
  let momentum = 0
  let drag: { x: number; y: number; at: number } | null = null
  const raycaster = new THREE.Raycaster()
  const element = renderer.domElement
  element.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'
  const release = () => {
    drag = null
    if (!wink?.held) return
    wink.held = false
    if (still) wink.until = 0
    invalidate()
    clearTimeout(restTimer)
    restTimer = setTimeout(
      () => {
        expression = calm
        invalidate()
      },
      expression === 'angry' ? 2500 : 900,
    )
  }
  const eyeAt = (e: PointerEvent) => {
    const box = element.getBoundingClientRect()
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), camera)
    const uv = raycaster.intersectObject(face)[0]?.uv
    if (!uv) return null
    const x = uv.x * 512 - gaze.x
    const y = (1 - uv.y) * 512 - gaze.y
    if (Math.hypot(x - LEFT_EYE[0], y - LEFT_EYE[1]) < 72) return -1
    if (Math.hypot(x - RIGHT_EYE[0], y - RIGHT_EYE[1]) < 72) return 1
    return null
  }
  const onDown = (e: PointerEvent) => {
    element.setPointerCapture(e.pointerId)
    const side = eyeAt(e)
    if (side) {
      const now = performance.now()
      if (expression !== 'annoyed' && expression !== 'angry' && expression !== 'dizzy') calm = expression
      pokes = [...pokes.filter((at) => now - at < POKE_WINDOW), now]
      wink = { side, held: true, until: now / 1000 + 0.12 }
      clearTimeout(restTimer)
      expression = pokedFace(pokes, now)
      if (expression === 'angry' && !still) startHop()
      invalidate()
      return
    }
    drag = { x: e.clientX, y: e.clientY, at: e.timeStamp }
    momentum = 0
  }
  const onMove = (e: PointerEvent) => {
    if (drag) {
      const turned = (e.clientX - drag.x) * 0.01
      spin += turned
      // The speed it coasts at on release, per 1/60 s, however often the pointer reports.
      momentum = turned / Math.max(0.25, (e.timeStamp - drag.at) * 0.06)
      tilt = Math.max(-0.5, Math.min(0.5, tilt + (e.clientY - drag.y) * 0.006))
      drag = { x: e.clientX, y: e.clientY, at: e.timeStamp }
      invalidate()
    }
  }
  // The whole page is watched, so the pupil follows the mouse anywhere on screen, not only over its canvas.
  const toward = (x: number, y: number, reach = 1) => towards(element.getBoundingClientRect(), x, y, reach)
  const onLook = (e: PointerEvent) => {
    if (!visible || still || drag || e.pointerType === 'touch') return
    const at = toward(e.clientX, e.clientY)
    if (!at) return
    pointer.x = at.x
    pointer.y = at.y
    pointer.active = true
  }
  const onLeave = () => {
    pointer.active = false
  }
  const faceFront = () => {
    spin = tilt = momentum = 0
    invalidate()
  }
  const listeners = [
    ['pointerdown', onDown],
    ['pointerup', release],
    ['pointercancel', release],
    ['pointermove', onMove],
    ['dblclick', faceFront],
  ] as const
  if (animate) for (const [name, handler] of listeners) element.addEventListener(name, handler as EventListener)
  if (animate) {
    window.addEventListener('pointermove', onLook)
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)
  }

  function resize() {
    const w = options.size?.width ?? container.clientWidth
    const h = options.size?.height ?? container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const distance = Math.max(1, 0.8 / camera.aspect)
    const middle = FLOOR * (1 - SIZE)
    camera.position.set(0, middle + 0.4, 5.3 * distance)
    camera.lookAt(0, middle, 0)
    camera.updateProjectionMatrix()
    // Resizing clears the canvas; drawing now keeps it from flashing empty while the room's top bar animates its size.
    if (visible && !document.hidden) draw(performance.now() / 1000)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)

  const mouth = new THREE.Vector3()
  let hopAt = Number.NEGATIVE_INFINITY
  // A hop asked for while another plays is dropped: starting over would put the notebook back on the floor at once.
  const startHop = () => {
    const now = performance.now() / 1000
    if (now - hopAt >= HOP_SECONDS) hopAt = now
  }
  let whirl = 0
  let lastSpin = 0
  let arrivedAt = -1
  let nextBlink = 2.2
  let frame = 0
  let drawnAt = -1
  let posed: Pose | null = null
  // The element that gets the place of the mouth: the pupil's own, or the parent of the canvas being painted.
  let host = container
  let restTimer: ReturnType<typeof setTimeout> | undefined
  function draw(t: number) {
    // Frames of 1/60 s since the last draw, so every ease below lasts the same at any refresh rate. A tab left in the background resumes as one slow frame.
    const frames = drawnAt < 0 ? 1 : Math.min(3, (t - drawnAt) * 60)
    drawnAt = t
    const target = aim ?? (pointer.active && !drag ? pointer : null)
    // The face gets there first and the body follows it.
    const glance = still ? 1 : eased(0.2, frames)
    const follow = still ? 1 : eased(0.07, frames)
    gaze.x += ((target?.x ?? 0) * 50 - gaze.x) * glance
    gaze.y += ((target?.y ?? 0) * 36 - gaze.y) * glance
    lean.x += ((target?.x ?? 0) - lean.x) * follow
    lean.y += ((target?.y ?? 0) - lean.y) * follow
    if (posed) {
      gaze.x = posed.x * 50
      gaze.y = posed.y * 36
      eyelid = posed.lid
    }
    const { lift, stretch } = hop((t - hopAt) / HOP_SECONDS)
    const breath = still ? 0 : Math.sin(t * 1.6) * 0.004
    // Taller means narrower, so the notebook keeps its volume, and its foot stays on the floor.
    const taller = breath + stretch * 0.07
    shadowMaterial.opacity = 1 - lift * 0.48
    ground.scale.setScalar(1 + lift * 0.15)
    notebook.scale.set(SIZE * (1 - breath - stretch * 0.05), SIZE * (1 + taller), SIZE)
    notebook.position.y = FLOOR * (1 - SIZE) + lift * 0.18 + (SIZE * HEIGHT * taller) / 2
    if (!drag && !still) {
      spin += momentum * frames
      momentum *= 0.94 ** frames
    }
    whirl = whirl * 0.985 ** frames + Math.abs(spin - lastSpin)
    lastSpin = spin
    if (whirl > DIZZY_WHIRL) {
      whirl = 0
      if (expression !== 'dizzy' && expression !== 'annoyed' && expression !== 'angry') calm = expression
      expression = 'dizzy'
      clearTimeout(restTimer)
      restTimer = setTimeout(() => {
        expression = calm
        invalidate()
      }, 2600)
    }
    const { rise, turn } = arrivedAt < 0 ? { rise: 0, turn: 0 } : arrival((t - arrivedAt) / ARRIVAL_SECONDS)
    notebook.position.y += rise
    shadowMaterial.opacity *= Math.max(0, 1 + rise / 0.6)
    notebook.rotation.set(tilt + lean.y * 0.08, -0.4 + spin + turn + lean.x * 0.25, 0)
    ground.rotation.y = notebook.rotation.y
    if (!still && t > nextBlink) {
      const phase = (t - nextBlink) / BLINK_SECONDS
      eyelid = blink(phase)
      if (phase >= 1) nextBlink = t + 2.4 + Math.random() * 2.6
    }
    if (wink) {
      const shut = wink.held || t < wink.until
      winkLid += ((shut ? 0 : 1) - winkLid) * (still ? 1 : eased(0.55, frames))
      if (!shut && winkLid > 0.98) wink = null
    }
    tabs.forEach((tab, i) => {
      tab.scale.x += (tabLength(SECTIONS[i].key, counts) - tab.scale.x) * (still ? 1 : eased(0.18, frames))
      tab.visible = tab.scale.x > 0.02
      tab.position.x = WIDTH / 2 - 0.08 + (TAB * tab.scale.x) / 2
    })
    const acting = posed?.expression ?? expression
    flush += ((acting === 'angry' ? 1 : 0) - flush) * (still ? 1 : eased(0.12, frames))
    flushMaterial.opacity = flush
    flushed.visible = flush > 0.01
    drawFace(t, frames)
    renderer.render(scene, camera)
    // The whistle's bubble and the sleeping Z's are HTML over the canvas: they follow the corner of the mouth on screen.
    // The bubble's tail points at a spot on the cover beside the mouth, so the gap narrows as the cover turns away.
    if (acting === 'whistling' || acting === 'sleepy') {
      const corner = MOUTH[0] + shown.mouthX + gaze.x + shown.mouthWidth
      const y = (0.5 - (MOUTH[1] + shown.mouthY + gaze.y) / 512) * FACE
      const onScreen = (x: number) => face.localToWorld(mouth.set((x / 512 - 0.5) * FACE, y, 0)).project(camera)
      host.style.setProperty('--speech-x', `${((onScreen(corner + SPEECH_GAP).x + 1) / 2) * 100}%`)
      host.style.setProperty('--mouth-x', `${((onScreen(corner).x + 1) / 2) * 100}%`)
      host.style.setProperty('--mouth-y', `${((1 - mouth.y) / 2) * 100}%`)
    }
  }
  function invalidate() {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(loop)
  }

  function loop(ms: number) {
    frame = 0
    draw(ms / 1000)
    if (!still) invalidate()
  }

  const visibilityChanged = () => {
    cancelAnimationFrame(frame)
    frame = 0
    invalidate()
  }
  const intersection = animate
    ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        visibilityChanged()
      })
    : null
  const motionChanged = () => {
    still = reducedMotion()
    if (still) {
      pointer.active = false
      eyelid = 1
      hopAt = Number.NEGATIVE_INFINITY
      arrivedAt = -1
      momentum = 0
    }
    invalidate()
  }
  const media = animate ? matchMedia('(prefers-reduced-motion: reduce)') : null
  const preference = animate ? new MutationObserver(motionChanged) : null
  media?.addEventListener('change', motionChanged)
  preference?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
  if (animate) document.addEventListener('visibilitychange', visibilityChanged)

  const pupil: PupilScene = {
    setColor(color) {
      cover = color.trim().toLowerCase()
      coverMaterial.color.set(color)
      spineMaterial.color.copy(coverMaterial.color)
      ribbonMaterial.color.copy(coverMaterial.color).multiplyScalar(0.55)
      invalidate()
    },
    setSections(next) {
      Object.assign(counts, next)
      layOut()
      invalidate()
    },
    setAccessories(next) {
      if (JSON.stringify(next) === JSON.stringify(worn)) return
      if (next.leather !== worn.leather) {
        leather ??= pressed(true)
        coverMaterial.bumpMap = next.leather ? leather : plain
        coverMaterial.roughness = spineMaterial.roughness = next.leather ? 0.56 : 0.66
        coverMaterial.bumpScale = next.leather ? 0.13 : 0.32
      }
      kc.clearRect(0, 0, 512, 720)
      kc.font = `76px ${EMOJI}`
      kc.textAlign = 'center'
      kc.textBaseline = 'middle'
      next.stickers.forEach((emoji, i) => {
        const [x, y, turn] = STICKER_SPOTS[i]
        kc.save()
        kc.translate(x, y)
        kc.rotate(turn)
        kc.fillStyle = PAPER
        kc.beginPath()
        kc.arc(0, 0, 62, 0, 7)
        kc.fill()
        kc.fillText(emoji, 0, 6)
        kc.restore()
      })
      stickerTexture.needsUpdate = true
      stickers.visible = next.stickers.length > 0
      ribbon.visible = next.ribbon
      hat.visible = next.hat
      if (next.tabs !== worn.tabs)
        for (const tab of tabs) {
          tab.geometry.dispose()
          tab.geometry = tabShape(next.tabs)
        }
      worn = next
      invalidate()
    },
    react(event) {
      const reaction = REACTIONS[event]
      clearTimeout(restTimer)
      // A change of face starts with a blink, unless one is already playing.
      const now = performance.now() / 1000
      if (!still && reaction.expression !== expression && now < nextBlink) nextBlink = now
      expression = reaction.expression
      if (reaction.hop && !still) startHop()
      if (reaction.entrance && !still) arrivedAt = performance.now() / 1000
      invalidate()
      if (reaction.hold)
        restTimer = setTimeout(() => {
          expression = 'attentive'
          invalidate()
          if (reaction.entrance && !still) startHop()
        }, reaction.hold)
    },
    capture() {
      return pupil.render().toDataURL('image/png')
    },
    render(turn = 0, pose, to) {
      spin = turn
      lastSpin = turn
      posed = pose ?? null
      if (!pose) {
        gaze.x = gaze.y = 0
        eyelid = 1
        resize()
      }
      host = to ?? container
      draw(0)
      host = container
      return element
    },
    talk(on) {
      talking = on
    },
    look(point) {
      aim = point && toward(point.x, point.y, 2.5)
      invalidate()
    },
    dispose() {
      cancelAnimationFrame(frame)
      clearTimeout(restTimer)
      observer.disconnect()
      visible = false
      intersection?.disconnect()
      preference?.disconnect()
      media?.removeEventListener('change', motionChanged)
      document.removeEventListener('visibilitychange', visibilityChanged)
      for (const [name, handler] of listeners) element.removeEventListener(name, handler as EventListener)
      window.removeEventListener('pointermove', onLook)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return
        object.geometry.dispose()
        for (const material of [object.material].flat()) {
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose()
          material.dispose()
        }
      })
      plain.dispose()
      leather?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      element.remove()
    },
  }

  stickers.visible = ribbon.visible = hat.visible = false
  pupil.setColor(options.color)
  if (options.accessories) pupil.setAccessories(options.accessories)
  pupil.setSections(options.sections ?? {})
  if (animate) {
    const box = container.getBoundingClientRect()
    visible = box.width > 0 && box.height > 0 && box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight
    intersection?.observe(container)
  }
  resize()
  if (!still) invalidate()
  return pupil
}
