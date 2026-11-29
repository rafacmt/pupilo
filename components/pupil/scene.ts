import * as THREE from 'three'
import type { AchievementId } from '../../lib/achievements'
import type { PupilEvent } from '../../lib/core/events'
import { reducedMotion } from '../../lib/preferences'
import { pressSeals, type Tier } from '../achievements/seal'
import {
  ARRIVAL_SECONDS,
  arrival,
  type Expression,
  easeFace,
  NEUTRAL,
  pageThickness,
  REACTIONS,
  SECTIONS,
  type Sections,
  tabLength,
  WAKE_SECONDS,
} from './reactions'

const INK = '#1b1c24'
const WIDTH = 1.86
const HEIGHT = 2.62
const COVER = 0.05
const FLOOR = -HEIGHT / 2
const SIZE = 0.6
const TAB = 0.5
const LEFT_EYE = [162, 220] as const
const RIGHT_EYE = [350, 220] as const
const MOUTH = [256, 346] as const

/** An earned achievement pressed into a cover. */
export type Seal = { id: AchievementId; tier: Tier }

export type PupilScene = {
  setColor(color: string): void
  /** The achievement seals pressed into the cover; `pressSeals` shows the first `COVER_SEALS`. */
  setSeals(seals: Seal[]): void
  setSections(next: Partial<Sections>): void
  react(event: PupilEvent): void
  /** Renders one frame and returns it as an image. Only for scenes created with `animate: false`. */
  capture(): string
  dispose(): void
}

/** `asleep`: a blank notebook with no face, until `react('pupil.awoke')` gives it one. */
type Options = {
  color: string
  sections?: Partial<Sections>
  animate?: boolean
  size?: { width: number; height: number }
  asleep?: boolean
  seals?: Seal[]
}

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

  // The grain, the pressed groove and the seals are one bump map, so all of them follow the cover colour.
  const [relief, rc] = canvas(512, 720)
  const grain = rc.createImageData(512, 720)
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = 125 + Math.random() * 6
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v
    grain.data[i + 3] = 255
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
  const bumpMap = new THREE.CanvasTexture(relief)
  function press(seals: Seal[]) {
    rc.putImageData(grain, 0, 0)
    rc.fillStyle = groove
    rc.fillRect(40, 0, 36, 720)
    pressSeals(rc, seals, 512, 720)
    bumpMap.needsUpdate = true
  }
  // The back cover has the grain and the groove but no seals, which would show there mirrored.
  press([])
  const [plain, pc] = canvas(512, 720)
  pc.drawImage(relief, 0, 0)
  press(options.seals ?? [])
  const coverMaterial = new THREE.MeshStandardMaterial({ roughness: 0.66, bumpMap, bumpScale: 0.32 })
  const backMaterial = new THREE.MeshStandardMaterial({ roughness: 0.66, bumpMap: new THREE.CanvasTexture(plain), bumpScale: 0.32 })
  const wrap = (geometry: THREE.ExtrudeGeometry) => {
    const position = geometry.attributes.position
    const uv = geometry.attributes.uv
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / WIDTH + 0.5, position.getY(i) / HEIGHT + 0.5)
    return geometry
  }
  const front = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), coverMaterial)
  const back = new THREE.Mesh(wrap(slab(WIDTH, HEIGHT, COVER, 0.1, 0.012)), backMaterial)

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

  const counts: Sections = { facts: 0, guesses: 0, doubts: 0, exam: null }
  const tabs = SECTIONS.map((section, i) => {
    const color = getComputedStyle(document.documentElement).getPropertyValue(`--section-${section.key}`).trim()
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
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.84), new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false }))
  face.position.x = 0.06
  notebook.add(face)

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
  let awake = !options.asleep
  let wokeAt = -1
  const shown = { ...NEUTRAL }
  const [eyeCanvas, ec] = canvas(220, 220)

  // Each eye is an ellipse cut by a top lid and a cheek, so one set of numbers morphs into another.
  function drawEye([x, y]: readonly [number, number], side: -1 | 1, color: string, drop: number) {
    const scale = side > 0 ? shown.rightScale : 1
    const w = shown.width * scale
    const h = Math.max(shown.height * scale * eyelid, 4)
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
      ec.arc(-w * 0.3 + shown.glintX, -h * 0.32 + shown.glintY, w * 0.22 * shown.glint, 0, 7)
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
    if (shown.cheek > 0.01) {
      const r = w * 1.3
      ec.beginPath()
      ec.arc(0, h - shown.cheek * 1.5 * h + r, r, 0, 7)
      ec.fill()
    }
    ec.restore()
    ec.globalCompositeOperation = 'source-over'
    ink.drawImage(eyeCanvas, x - 110, y - 110 + drop)
  }
  function drawMouth(color: string, drop: number) {
    const x = MOUTH[0] + shown.mouthX
    const y = MOUTH[1] + drop
    const curve = shown.smile * shown.mouthWidth * 0.9
    ink.strokeStyle = ink.fillStyle = color
    ink.lineWidth = 11
    ink.lineCap = ink.lineJoin = 'round'
    ink.beginPath()
    ink.moveTo(x - shown.mouthWidth, y)
    ink.quadraticCurveTo(x, y + curve, x + shown.mouthWidth, y)
    if (shown.mouthOpen > 0.05) {
      ink.quadraticCurveTo(x, y + curve + shown.mouthOpen * 34, x - shown.mouthWidth, y)
      ink.closePath()
      ink.fill()
    }
    ink.stroke()
  }
  function drawFace() {
    easeFace(shown, expression, still ? 1 : 0.22)
    ink.clearRect(0, 0, 512, 512)
    if (!awake) {
      faceTexture.needsUpdate = true
      return
    }
    // A faint light copy below the ink reads as the edge of a pressed shape.
    for (const [color, drop] of [
      ['rgba(255,255,255,.32)', 2.5],
      [INK, 0],
    ] as const) {
      drawEye(LEFT_EYE, -1, color, drop)
      drawEye(RIGHT_EYE, 1, color, drop)
      drawMouth(color, drop)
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
    tabs.forEach((tab, i) => {
      tab.position.z = thickness * (0.3 - i * 0.2)
    })
    paper.repeat.y = Math.max(3, Math.round(thickness * 20))
    shadow.scale.set(SIZE * (WIDTH + 0.7), SIZE * (thickness + 0.9), 1)
  }

  const pointer = { x: 0, y: 0 }
  const lean = { x: 0, y: 0 }
  let spin = 0
  let tilt = 0
  let momentum = 0
  let drag: { x: number; y: number } | null = null
  const element = renderer.domElement
  element.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'
  const release = () => {
    drag = null
  }
  const onDown = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY }
    momentum = 0
    element.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (drag) {
      momentum = (e.clientX - drag.x) * 0.01
      spin += momentum
      tilt = Math.max(-0.5, Math.min(0.5, tilt + (e.clientY - drag.y) * 0.006))
      drag = { x: e.clientX, y: e.clientY }
      pointer.x = pointer.y = 0
      return
    }
    const box = element.getBoundingClientRect()
    pointer.x = ((e.clientX - box.left) / box.width) * 2 - 1
    pointer.y = ((e.clientY - box.top) / box.height) * 2 - 1
  }
  const onLeave = () => {
    pointer.x = pointer.y = 0
  }
  const faceFront = () => {
    spin = tilt = momentum = 0
  }
  const listeners = [
    ['pointerdown', onDown],
    ['pointerup', release],
    ['pointercancel', release],
    ['pointermove', onMove],
    ['pointerleave', onLeave],
    ['dblclick', faceFront],
  ] as const
  if (animate) for (const [name, handler] of listeners) element.addEventListener(name, handler as EventListener)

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
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)

  let hop = 0
  let arrivedAt = -1
  let nextBlink = 2.2
  let frame = 0
  let restTimer: ReturnType<typeof setTimeout> | undefined
  function draw(t: number) {
    // A blank notebook is not a pupil yet: it stands still until it wakes, so its first movement is the waking.
    lean.x += ((awake ? pointer.x : 0) - lean.x) * 0.08
    lean.y += ((awake ? pointer.y : 0) - lean.y) * 0.08
    hop *= 0.9
    const jump = Math.sin(hop * Math.PI) * 0.3
    const breath = still || !awake ? 0 : Math.sin(t * 1.6) * 0.004
    shadowMaterial.opacity = 1 - jump * 1.6
    ground.scale.setScalar(1 + jump * 0.5)
    notebook.scale.set(SIZE * (1 - breath), SIZE * (1 + breath - jump * 0.06), SIZE)
    notebook.position.y = FLOOR * (1 - SIZE) + jump * 0.6 + (SIZE * HEIGHT * (breath - jump * 0.06)) / 2
    if (!drag) {
      spin += momentum
      momentum *= 0.94
    }
    const { rise, turn } = arrivedAt < 0 ? { rise: 0, turn: 0 } : arrival((t - arrivedAt) / ARRIVAL_SECONDS)
    notebook.position.y += rise
    shadowMaterial.opacity *= Math.max(0, 1 + rise / 0.6)
    notebook.rotation.set(tilt + lean.y * 0.06, -0.4 + spin + turn + lean.x * 0.3, 0)
    ground.rotation.y = notebook.rotation.y
    if (wokeAt >= 0) {
      const p = (t - wokeAt) / WAKE_SECONDS
      eyelid = p < 1 ? 1 - (1 - p) ** 3 : 1
      if (p >= 1) {
        wokeAt = -1
        hop = 1
        nextBlink = t + 2.4
      }
    } else if (!still && t > nextBlink) {
      const phase = (t - nextBlink) / 0.16
      eyelid = phase < 1 ? Math.abs(1 - phase * 2) : 1
      if (phase >= 1) nextBlink = t + 2.4 + Math.random() * 2.6
    }
    tabs.forEach((tab, i) => {
      tab.scale.x += (tabLength(SECTIONS[i].key, counts) - tab.scale.x) * (still ? 1 : 0.18)
      tab.visible = tab.scale.x > 0.02
      tab.position.x = WIDTH / 2 - 0.08 + (TAB * tab.scale.x) / 2
    })
    drawFace()
    renderer.render(scene, camera)
  }
  const loop = (ms: number) => {
    draw(ms / 1000)
    frame = requestAnimationFrame(loop)
  }

  const pupil: PupilScene = {
    setColor(color) {
      coverMaterial.color.set(color).convertSRGBToLinear()
      backMaterial.color.copy(coverMaterial.color)
      spineMaterial.color.copy(coverMaterial.color)
    },
    setSections(next) {
      Object.assign(counts, next)
      layOut()
    },
    setSeals(seals) {
      press(seals)
    },
    react(event) {
      const reaction = REACTIONS[event]
      clearTimeout(restTimer)
      expression = reaction.expression
      eyelid = 1
      if (reaction.hop && !still) hop = 1
      if (reaction.entrance && !still) arrivedAt = performance.now() / 1000
      if (reaction.wake) {
        awake = true
        if (!still) {
          eyelid = 0
          wokeAt = performance.now() / 1000
        }
      }
      if (reaction.hold)
        restTimer = setTimeout(() => {
          expression = 'attentive'
          if (reaction.entrance && !still) hop = 1
        }, reaction.hold)
    },
    capture() {
      resize()
      draw(0)
      return element.toDataURL('image/png')
    },
    dispose() {
      cancelAnimationFrame(frame)
      clearTimeout(restTimer)
      observer.disconnect()
      for (const [name, handler] of listeners) element.removeEventListener(name, handler as EventListener)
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
