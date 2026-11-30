import * as THREE from 'three'
import type { PupilEvent } from '../../lib/core/events'
import { reducedMotion } from '../../lib/preferences'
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
const WIDTH = 1.86
const HEIGHT = 2.62
const COVER = 0.05
const FLOOR = -HEIGHT / 2
const SIZE = 0.6
const TAB = 0.5
const FACE = 1.84
const LEFT_EYE = [142, 246] as const
const RIGHT_EYE = [370, 246] as const
/** How far toward the middle a shaped eye sits from the plain eye's place, and its size. */
const SHAPES = { heart: { inward: 20, size: 77.7 }, star: { inward: 5.5, size: 58 }, swirl: { inward: 0, size: 58 } }
/** The star as the owner drew it, around its centre, with rounded tips. */
const STAR_OUTLINE =
  'M-4.6 -61.2C-2.8 -65.1 2.8 -65.1 4.5 -61.2L18.5 -30.6C19.2 -29 20.8 -27.9 22.5 -27.7L55.9 -23.9C60.2 -23.4 61.9 -18.1 58.8 -15.2L33.9 7.5C32.6 8.7 32 10.5 32.4 12.2L39.1 45.2C40 49.4 35.5 52.7 31.8 50.6L2.5 34C0.9 33.1 -0.9 33.1 -2.5 34L-31.8 50.6C-35.5 52.7 -40 49.4 -39.1 45.2L-32.4 12.2C-32 10.5 -32.6 8.7 -33.9 7.5L-58.7 -15.2C-61.9 -18.1 -60.2 -23.4 -55.9 -23.9L-22.5 -27.7C-20.7 -27.9 -19.2 -29 -18.5 -30.6L-4.6 -61.2Z'
const MOUTH = [256, 346] as const
/** Seconds between two puffs of a whistle: the mouth puckers once per note in the speech bubble. */
const WHISTLE_BEAT = 0.8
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
  react(event: PupilEvent): void
  /** Renders one frame and returns it as an image, turned `turn` radians from its usual pose. Only for scenes created with `animate: false`. */
  capture(turn?: number): string
  /** Draws one frame into `target`, turned `turn` radians, with its face in `pose` and its body still, and keeps the place of the mouth on `target`'s parent while it whistles or sleeps. Only for scenes created with `animate: false`. */
  paint(target: HTMLCanvasElement, turn: number, pose: Pose): void
  /** Looks at a point on the page, in client coordinates, over the mouse; `null` goes back to following the mouse. */
  look(point: { x: number; y: number } | null): void
  /** Moves the mouth as if talking, while `on`. */
  talk(on: boolean): void
  dispose(): void
}

type Options = { color: string; sections?: Partial<Sections>; animate?: boolean; size?: { width: number; height: number } }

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

/**
 * The pupil character: a 3D notebook with a face on its cover, drawn into `container`.
 * The app reports events with `react`; the character picks the expression. It holds no knowledge.
 */
export function createPupilScene(container: HTMLElement, options: Options): PupilScene {
  const animate = options.animate ?? true
  const still = !animate || reducedMotion()
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !animate })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputEncoding = THREE.sRGBEncoding
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc3c6d6, 0.86))
  const key = new THREE.DirectionalLight(0xffffff, 0.34)
  key.position.set(-3.5, 6, 6)
  scene.add(key)

  const matte = (color: string, roughness: number) =>
    new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness: 0 })
  const notebook = new THREE.Group()
  scene.add(notebook)

  // The grain and the pressed groove are one bump map, so both follow the cover colour.
  const [relief, rc] = canvas(512, 720)
  const grain = rc.createImageData(512, 720)
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = 125 + Math.random() * 6
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v
    grain.data[i + 3] = 255
  }
  rc.putImageData(grain, 0, 0)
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
  const coverMaterial = new THREE.MeshStandardMaterial({ roughness: 0.66, bumpMap: new THREE.CanvasTexture(relief), bumpScale: 0.32 })
  const wrap = (geometry: THREE.ExtrudeGeometry) => {
    const position = geometry.attributes.position
    const uv = geometry.attributes.uv
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / WIDTH + 0.5, position.getY(i) / HEIGHT + 0.5)
    return geometry
  }
  const front = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), coverMaterial)
  const back = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), coverMaterial)

  const [stripes, sc] = canvas(4, 16)
  sc.fillStyle = '#f6f6f9'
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
  const counts: Sections = { facts: 0, guesses: 0, doubts: 0, exam: null }
  const tabs = SECTIONS.map((section, i) => {
    const color = token(`--section-${section.key}`)
    const tab = new THREE.Mesh(slab(TAB, 0.28, 0.018, 0.05, 0.005), matte(color, 0.9))
    tab.position.y = 0.82 - i * 0.4
    tab.scale.x = 0.001
    notebook.add(tab)
    return tab
  })

  const [faceCanvas, ink] = canvas(512, 512)
  const faceTexture = new THREE.CanvasTexture(faceCanvas)
  faceTexture.encoding = THREE.sRGBEncoding
  faceTexture.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const face = new THREE.Mesh(new THREE.PlaneGeometry(FACE, FACE), new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false }))
  face.position.x = 0.06
  face.renderOrder = 1
  notebook.add(face)

  // Anger flushes the top of the cover: a dark red that fades out by the middle, on a plane just over the front cover and under the face.
  const [heatCanvas, hc] = canvas(256, 360)
  const red = new THREE.Color(token('--pupil-red')).lerp(new THREE.Color(INK), 0.25)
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
  heatTexture.encoding = THREE.sRGBEncoding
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
    const scale = (side > 0 ? shown.rightScale : 1) * Math.max(0, 1 - eyeSize)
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
    const r = SHAPES[eyeShape].size * eyeSize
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
      const twinkle = eyeSize * (1 + 0.1 * Math.sin(t * 7))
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
    ink.strokeStyle = ink.fillStyle = color
    ink.lineWidth = 11
    ink.lineCap = ink.lineJoin = 'round'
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
    clearTimeout(restTimer)
    restTimer = setTimeout(
      () => {
        expression = calm
      },
      expression === 'angry' ? 2500 : 900,
    )
  }
  const eyeAt = (e: PointerEvent) => {
    const box = element.getBoundingClientRect()
    raycaster.setFromCamera({ x: ((e.clientX - box.left) / box.width) * 2 - 1, y: -((e.clientY - box.top) / box.height) * 2 + 1 }, camera)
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
    }
  }
  // The whole page is watched, so the pupil follows the mouse anywhere on screen, not only over its canvas.
  const toward = (x: number, y: number, reach = 1) => towards(element.getBoundingClientRect(), x, y, reach)
  const onLook = (e: PointerEvent) => {
    if (drag || e.pointerType === 'touch') return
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
  }
  const listeners = [
    ['pointerdown', onDown],
    ['pointerup', release],
    ['pointercancel', release],
    ['pointermove', onMove],
    ['dblclick', faceFront],
  ] as const
  if (animate) for (const [name, handler] of listeners) element.addEventListener(name, handler as EventListener)
  const following = animate && !still
  if (following) {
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
    renderer.render(scene, camera)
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
    const glance = eased(0.2, frames)
    const follow = eased(0.07, frames)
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
    if (!drag) {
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
    if (acting === 'whistling' || acting === 'sleepy') {
      const corner = (MOUTH[0] + shown.mouthX + gaze.x + shown.mouthWidth) / 512
      mouth.set((corner - 0.5) * FACE, (0.5 - (MOUTH[1] + shown.mouthY + gaze.y) / 512) * FACE, 0)
      face.localToWorld(mouth).project(camera)
      host.style.setProperty('--mouth-x', `${((mouth.x + 1) / 2) * 100}%`)
      host.style.setProperty('--mouth-y', `${((1 - mouth.y) / 2) * 100}%`)
    }
  }
  const loop = (ms: number) => {
    draw(ms / 1000)
    frame = requestAnimationFrame(loop)
  }

  const pupil: PupilScene = {
    setColor(color) {
      cover = color.trim().toLowerCase()
      coverMaterial.color.set(color).convertSRGBToLinear()
      spineMaterial.color.copy(coverMaterial.color)
    },
    setSections(next) {
      Object.assign(counts, next)
      layOut()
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
      if (reaction.hold)
        restTimer = setTimeout(() => {
          expression = 'attentive'
          if (reaction.entrance && !still) startHop()
        }, reaction.hold)
    },
    capture(turn = 0) {
      spin = turn
      lastSpin = turn
      posed = null
      gaze.x = gaze.y = 0
      eyelid = 1
      resize()
      draw(0)
      return element.toDataURL('image/png')
    },
    paint(target, turn, pose) {
      spin = turn
      lastSpin = turn
      posed = pose
      host = target.parentElement ?? container
      draw(0)
      host = container
      if (target.width !== element.width || target.height !== element.height) {
        target.width = element.width
        target.height = element.height
      }
      const context = target.getContext('2d')
      context?.clearRect(0, 0, target.width, target.height)
      context?.drawImage(element, 0, 0)
    },
    talk(on) {
      talking = on
    },
    look(point) {
      aim = point && toward(point.x, point.y, 2.5)
    },
    dispose() {
      cancelAnimationFrame(frame)
      clearTimeout(restTimer)
      observer.disconnect()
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
      renderer.dispose()
      renderer.forceContextLoss()
      element.remove()
    },
  }

  pupil.setColor(options.color)
  pupil.setSections(options.sections ?? {})
  resize()
  if (animate) frame = requestAnimationFrame(loop)
  return pupil
}
