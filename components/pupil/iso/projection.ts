import * as THREE from 'three'
import type { TabShape } from '../../../lib/badges'
import { LIVE } from '../../stationery/figures'
import type { Sections } from '../reactions'

/**
 * The drawn pupil's camera, as three.js needs it. The world uses the stationery kit's own coordinates (x along the
 * cover's width, y through the book from back to front, z up, in the units of `scripts/stationery/figures.mjs`), and
 * the screen is the drawn pupil's 128 by 172 box, so a 3D frame lands on exactly the pixels of the SVG drawing.
 */
export const BOX = { width: 128, height: 172 } as const
/**
 * The area the 3D frame covers: the box with room on every side, in box units, since an open cover swings out past it.
 * The canvas sits this much outside the box; the face and the halo stay in the box's own viewBox.
 */
export const MARGIN = 96
export const FRAME = { width: BOX.width + 2 * MARGIN, height: BOX.height + 2 * MARGIN } as const

const { origin, scale, azimuth, elevation } = LIVE.projection
const A = (azimuth * Math.PI) / 180
const E = (elevation * Math.PI) / 180
const [sA, cA, sE, cE] = [Math.sin(A), Math.cos(A), Math.sin(E), Math.cos(E)]
const K = scale * Math.sqrt(1.6)
/** How deep the scene may reach toward or away from the viewer, in world units, before it is clipped. */
const DEPTH = 200

export type Vec3 = [number, number, number]

/** A world point on the 128 by 172 box, the same as the kit's `iso`. */
export function toScreen([x, y, z]: Vec3): [number, number] {
  return [origin[0] + (x * sA - y * cA) * K, origin[1] + ((x * cA + y * sA) * sE - z * cE) * K]
}

/** The direction toward the viewer, in world units: a face whose normal points this way is seen. */
export const TOWARD_VIEWER: Vec3 = [cA * cE, sA * cE, sE]

/**
 * A camera that projects like the kit: orthographic, at the drawing's azimuth and elevation, with no vanishing point.
 * Its view matrix is the identity, so meshes are placed in kit coordinates. The matrix flips handedness, so
 * materials should be double-sided.
 */
export function isoCamera(): THREE.Camera {
  const camera = new THREE.Camera()
  const { width: w, height: h } = FRAME
  const [ox, oy] = [origin[0] + MARGIN, origin[1] + MARGIN]
  camera.projectionMatrix.set(
    (2 * K * sA) / w,
    (-2 * K * cA) / w,
    0,
    (2 * ox) / w - 1,
    (-2 * K * cA * sE) / h,
    (-2 * K * sA * sE) / h,
    (2 * K * cE) / h,
    1 - (2 * oy) / h,
    -TOWARD_VIEWER[0] / DEPTH,
    -TOWARD_VIEWER[1] / DEPTH,
    -TOWARD_VIEWER[2] / DEPTH,
    0,
    0,
    0,
    0,
    1,
  )
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  return camera
}

/** A plane on a cover: its top-left corner, and one unit to the right and one unit down along it, in world units. */
export type Plane = { origin: Vec3; u: Vec3; v: Vec3 }

/** The SVG transform that maps a plane's own units (x right, y down) onto the 128 by 172 box. */
export function planeMatrix({ origin: at, u, v }: Plane) {
  const o = toScreen(at)
  const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
  const [ux, uy] = toScreen(add(at, u))
  const [vx, vy] = toScreen(add(at, v))
  const f = (n: number) => Math.round(n * 1000) / 1000
  return `matrix(${f(ux - o[0])} ${f(uy - o[1])} ${f(vx - o[0])} ${f(vy - o[1])} ${f(o[0])} ${f(o[1])})`
}

/**
 * The notebook's body in 3D: covers, spine, pages and tabs, in flat colours, with the front cover on a hinge.
 * `resolve` turns a CSS colour expression (tokens and color-mix included) into a colour three.js can read.
 */
export type IsoBody = {
  group: THREE.Group
  /** The cover colour, any CSS colour. Every tone of the cover, spine and band derives from it. */
  setColor(cover: string): void
  setSections(sections: Sections): void
  /** The shape of the tabs' outer ends. */
  setTabShape(shape: TabShape): void
  /** The bookmark elastic's wraps over the cover's top edge and inside it, in a CSS colour; `null` takes them off. */
  setElastic(color: string | null): void
  /** Puts the Santa hat on the top of the book's body, which it stays on when the cover opens, or takes it off. */
  setHat(on: boolean): void
  /** Bends the hat's soft top sideways, from -1 to 1: its wobble as the pupil breathes. */
  swayHat(amount: number): void
  /** How far the front cover is open, in radians round its hinge by the spine: 0 closed, up to about 2.8. */
  setOpen(angle: number): void
  /** How red the cover is, 0 to 1: strongest at the top, top faces included, fading down the body. */
  setFlush(amount: number): void
  /** The outer face of the front cover as it stands now: 42 units wide and 58 down, the plane the face is drawn on. */
  coverPlane(): Plane
  /** The inside of the front cover, read left to right once the cover is open: 42 units wide and 58 down. */
  insidePlane(): Plane
  dispose(): void
}
