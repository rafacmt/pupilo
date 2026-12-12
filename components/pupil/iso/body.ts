import * as THREE from 'three'
import type { TabShape } from '../../../lib/badges'
import { SECTIONS, type Sections, tabLength } from '../reactions'
import { type IsoBody, type Plane, TOWARD_VIEWER } from './projection'

type Point = [number, number]
/** What paints a vertex: the top tone, or a side whose outward normal in plan is [nx, ny]. */
type Role = 'top' | Point
type Palette = { top: THREE.Color; paper: THREE.Color; shades: THREE.Color[]; flushed?: Palette }
type Solid = { mesh: THREE.Mesh; roles: Role[]; palette?: Palette }

const H = 58
/** Sides are cut into this many bands up their height, so a colour can change from the foot to the top. */
const BANDS = 12
/** How red the flush makes a point at height `z`: nothing below a fifth of the height, full at the top, easing in. */
const flushAt = (z: number) => Math.max(0, Math.min(1, (z - 0.2 * H) / (0.8 * H))) ** 1.6
const mixed = new THREE.Color()
/** The red an angry pupil turns, the same on every cover. `flush` in drawing.ts uses the same. */
const FLUSH_RED = 'color-mix(in oklch, var(--pupil-red) 82%, var(--deep))'
/** The front cover turns about the middle of its own thickness at the spine's end, so its end stays round the hinge. */
const PIVOT: Point = [-21, 3.5]
const KNUCKLE = 0.7
const TABS = SECTIONS.map((s) => `var(--section-${s.key})`)
// The kit's light in plan, `[-sinA, cosA]` in iso-kit.mjs `extrude`, from the camera's own azimuth.
const LIGHT: Point = (() => {
  const [x, y] = TOWARD_VIEWER
  const length = Math.hypot(x, y)
  return [-y / length, x / length]
})()
// `--anatomy-shade-0..3` in figures.mjs `tint`: the colour mixed toward ink by 26, 19, 13 and 7%.
const SHADE_MIX = [26, 19, 13, 7]

/** The kit's `roundedPlan`: a rounded rectangle as a ring, `steps` segments per corner; with no radius, the four corners. */
function roundedPlan({ x, y, w, d, r }: { x: number; y: number; w: number; d: number; r: number }, steps: number): Point[] {
  const radius = Math.max(0, Math.min(r, w / 2, d / 2))
  const corners: [number, number, number][] = [
    [x + w - radius, y + radius, -90],
    [x + w - radius, y + d - radius, 0],
    [x + radius, y + d - radius, 90],
    [x + radius, y + radius, 180],
  ]
  const out: Point[] = []
  for (const [cx, cy, start] of corners) {
    const count = radius > 0 ? steps : 0
    for (let step = 0; step <= count; step++) {
      const angle = ((start + (count ? (90 * step) / count : 45)) * Math.PI) / 180
      out.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)])
    }
  }
  return out
}

// The spine and the page block as in figures.mjs `SPINE`, `spineRing` and `pagesRing`: keep the numbers equal.
const SPINE = { x: -21, half: 4.2, inner: 2.8, outer: 1.8, steps: 12 }
const arcOf = (radiusY: number, bulge: number, from: number, to: number) =>
  Array.from({ length: SPINE.steps + 1 }, (_, n): Point => {
    const angle = from + ((to - from) * n) / SPINE.steps
    return [SPINE.x - bulge * Math.cos(angle), radiusY * Math.sin(angle)]
  })
const THICK = SPINE.half - SPINE.inner
const spineRing = (): Point[] => [
  ...arcOf(SPINE.half, SPINE.outer, Math.PI / 2, -Math.PI / 2),
  ...arcOf(SPINE.inner, SPINE.outer - THICK, -Math.PI / 2, Math.PI / 2),
]
function pagesRing(right = 19.8, r = 0.6): Point[] {
  const y = SPINE.inner
  const corner = (cx: number, cy: number, start: number) =>
    Array.from({ length: 3 }, (_, n): Point => {
      const angle = ((start + 45 * n) * Math.PI) / 180
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
    })
  return [...corner(right - r, -y + r, -90), ...corner(right - r, y - r, 0), ...arcOf(y, SPINE.outer - THICK, Math.PI / 2, -Math.PI / 2)]
}
const circle = ([cx, cy]: Point, r: number, steps = 16) =>
  Array.from({ length: steps }, (_, n): Point => [cx + r * Math.cos((2 * Math.PI * n) / steps), cy + r * Math.sin((2 * Math.PI * n) / steps)])

/** A ring stood up from z0 to z1, convex or not: its sides and its top, never its bottom, which the camera cannot see. */
function prism(ring: Point[], z0: number, z1: number, offset: Point = [0, 0]): { geometry: THREE.BufferGeometry; roles: Role[] } {
  const pts = ring.map(([x, y]): Point => [x - offset[0], y - offset[1]])
  let area = 0
  pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length]
    area += ax * by - bx * ay
  })
  const positions: number[] = []
  const roles: Role[] = []
  pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length]
    const [dx, dy] = [bx - ax, by - ay]
    const length = Math.hypot(dx, dy)
    if (length < 1e-9) return
    const normal: Point = area > 0 ? [dy / length, -dx / length] : [-dy / length, dx / length]
    for (let band = 0; band < BANDS; band++) {
      const [lo, hi] = [z0 + ((z1 - z0) * band) / BANDS, z0 + ((z1 - z0) * (band + 1)) / BANDS]
      positions.push(ax, ay, lo, bx, by, lo, bx, by, hi, ax, ay, lo, bx, by, hi, ax, ay, hi)
      for (let n = 0; n < 6; n++) roles.push(normal)
    }
  })
  const contour = pts.map(([x, y]) => new THREE.Vector2(x, y))
  for (const triangle of THREE.ShapeUtils.triangulateShape(contour, [])) {
    for (const i of triangle) positions.push(pts[i][0], pts[i][1], z1)
    roles.push('top', 'top', 'top')
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.length), 3))
  return { geometry, roles }
}

/**
 * A side tab's outline seen from the front, in (x, z): from the pages' edge at x0 out to x1, z0 to z1, its outer end
 * cut as the old 3D pupil's `tabShape`: straight, a V notch, a point, or round. The cut is 43% of the tab's height.
 */
function tabOutline(kind: TabShape, x0: number, x1: number, z0: number, z1: number): Point[] {
  const mid = (z0 + z1) / 2
  const half = (z1 - z0) / 2
  const cut = Math.min(half * 0.86, (x1 - x0) * 0.8)
  if (kind === 'swallow')
    return [
      [x0, z0],
      [x1, z0],
      [x1 - cut, mid],
      [x1, z1],
      [x0, z1],
    ]
  if (kind === 'point')
    return [
      [x0, z0],
      [x1 - cut, z0],
      [x1, mid],
      [x1 - cut, z1],
      [x0, z1],
    ]
  if (kind === 'round') {
    const r = Math.min(half, x1 - x0)
    const arc = Array.from({ length: 9 }, (_, n): Point => {
      const angle = -Math.PI / 2 + (Math.PI * n) / 8
      return [x1 - r + r * Math.cos(angle), mid + half * Math.sin(angle)]
    })
    return [[x0, z0], ...arc, [x0, z1]]
  }
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
}

/** An outline in (x, z) stood out through y0..y1: a flat plate such as a tab, its front and back faces and its edges. */
function plate(outline: Point[], y0: number, y1: number): { geometry: THREE.BufferGeometry; roles: Role[] } {
  let area = 0
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    area += ax * bz - bx * az
  })
  const positions: number[] = []
  const roles: Role[] = []
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    const [dx, dz] = [bx - ax, bz - az]
    const length = Math.hypot(dx, dz)
    if (length < 1e-9) return
    const [nx, nz] = area > 0 ? [dz / length, -dx / length] : [-dz / length, dx / length]
    // An edge facing up reads as a top; any other as a side facing left or right.
    const role: Role = nz > 0.5 ? 'top' : [nx >= 0 ? 1 : -1, 0]
    positions.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az)
    for (let n = 0; n < 6; n++) roles.push(role)
  })
  const contour = outline.map(([x, z]) => new THREE.Vector2(x, z))
  for (const [y, role] of [
    [y1, [0, 1]],
    [y0, [0, -1]],
  ] as [number, Role][]) {
    for (const triangle of THREE.ShapeUtils.triangulateShape(contour, [])) {
      for (const i of triangle) positions.push(outline[i][0], y, outline[i][1])
      roles.push(role, role, role)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.length), 3))
  return { geometry, roles }
}

/**
 * Colours any mesh by its faces the way `prism` does: a face looking up takes the top tone, any other the shade of the way
 * it faces in plan. For round things, such as the hat, whose faces are neither flat tops nor upright sides.
 */
function faceted(geometry: THREE.BufferGeometry): { geometry: THREE.BufferGeometry; roles: Role[] } {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const positions = flat.getAttribute('position') as THREE.BufferAttribute
  const roles: Role[] = []
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i < positions.count; i += 3) {
    a.fromBufferAttribute(positions, i)
    b.fromBufferAttribute(positions, i + 1)
    c.fromBufferAttribute(positions, i + 2)
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    const plan = Math.hypot(n.x, n.y)
    const role: Role = n.z > 0.55 || plan < 1e-6 ? 'top' : [n.x / plan, n.y / plan]
    roles.push(role, role, role)
  }
  flat.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.count * 3), 3))
  return { geometry: flat, roles }
}

/**
 * A Santa hat resting on the top of the book's body: a thick fur roll round its foot, wider than the book is deep and
 * sitting over the top edges, a red cone that rises from inside the roll and droops to the right, and a ball at its tip.
 * In world units, flat-shaded like the rest of the body. `sway` bends the soft top of the cone sideways, for its wobble.
 */
function hatParts() {
  const base = { x: -1.5, y: -0.7, z: 59.6 }
  const RINGS = 16
  const AROUND = 20
  // The cone as rings up a bent centreline: each ring an ellipse, narrower as it rises, the tip falling to the right. A sway
  // moves each ring by the square of its height, so the foot stays in the roll and the top swings most.
  const ring = (s: number, sway: number) => ({
    x: base.x + 12 * s ** 2.2 + sway * 2.4 * s ** 2,
    y: base.y,
    z: base.z + 0.8 + 26 * s - 11 * s ** 3 - Math.abs(sway) * 0.9 * s ** 2,
    rx: 10.8 * (1 - s) ** 1.05 + 0.5,
    ry: 3.6 * (1 - s) ** 1.05 + 0.5,
  })
  const conePositions = (sway: number) => {
    const points = Array.from({ length: RINGS + 1 }, (_, i) => {
      const r = ring(i / RINGS, sway)
      return Array.from({ length: AROUND }, (_, j) => {
        const angle = (j / AROUND) * Math.PI * 2
        return [r.x + r.rx * Math.cos(angle), r.y + r.ry * Math.sin(angle), r.z]
      })
    })
    const out: number[] = []
    for (let i = 0; i < RINGS; i++)
      for (let j = 0; j < AROUND; j++) {
        const [p, q, r, t] = [points[i][j], points[i][(j + 1) % AROUND], points[i + 1][(j + 1) % AROUND], points[i + 1][j]]
        out.push(...p, ...q, ...r, ...p, ...r, ...t)
      }
    return out
  }
  const coneGeometry = new THREE.BufferGeometry()
  coneGeometry.setAttribute('position', new THREE.Float32BufferAttribute(conePositions(0), 3))
  const tipAt = (sway: number) => {
    const tip = ring(1, sway)
    return [tip.x + 0.6, tip.y, tip.z - 1.2] as const
  }
  const ball = new THREE.IcosahedronGeometry(2.8, 1)
  // The fur: a round tube along an ellipse round the cone's foot, as thick as a soft roll, deeper than the book.
  const [A, B, TUBE, ROUND, CROSS] = [12, 3.6, 2.8, 30, 10]
  const fur: number[] = []
  const at = (i: number, k: number) => {
    const theta = (i / ROUND) * Math.PI * 2
    const phi = (k / CROSS) * Math.PI * 2
    const [cx, cy] = [A * Math.cos(theta), B * Math.sin(theta)]
    const [nx, ny] = [B * Math.cos(theta), A * Math.sin(theta)]
    const length = Math.hypot(nx, ny)
    const out = Math.cos(phi) * TUBE
    return [base.x + cx + (nx / length) * out, base.y + cy + (ny / length) * out, base.z + Math.sin(phi) * TUBE]
  }
  for (let i = 0; i < ROUND; i++)
    for (let k = 0; k < CROSS; k++) {
      const [p, q, r, t] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
      fur.push(...p, ...q, ...r, ...p, ...r, ...t)
    }
  const furGeometry = new THREE.BufferGeometry()
  furGeometry.setAttribute('position', new THREE.Float32BufferAttribute(fur, 3))
  return { cone: faceted(coneGeometry), ball: faceted(ball), fur: faceted(furGeometry), conePositions, tipAt }
}

/** The kit's shade for a side facing `normal` (iso-kit.mjs `extrude`): `lit = (n·L + 1) / 2`, then one of SHADES = 4 bands. */
function shadeOf([nx, ny]: Point) {
  const lit = (nx * LIGHT[0] + ny * LIGHT[1] + 1) / 2
  return Math.min(3, Math.max(0, Math.floor(lit * 4)))
}

/** Colours every vertex of a solid; `turn` is how far it is rotated about z, so its sides take the shade they face now. */
function paint(solid: Solid, turn = 0, plainInside = false, flush = 0) {
  const { palette, roles } = solid
  if (!palette) return
  const colors = solid.mesh.geometry.getAttribute('color') as THREE.BufferAttribute
  const positions = solid.mesh.geometry.getAttribute('position') as THREE.BufferAttribute
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const tone = (p: Palette, role: Role) => {
    if (role === 'top') return p.top
    if (plainInside && role[1] < -0.99) return p.paper
    return p.shades[shadeOf([role[0] * c - role[1] * s, role[0] * s + role[1] * c])]
  }
  roles.forEach((role, i) => {
    mixed.copy(tone(palette, role))
    const red = flush > 0.005 && palette.flushed ? flush * flushAt(positions.getZ(i)) : 0
    if (red > 0) mixed.lerp(tone(palette.flushed as Palette, role), red)
    colors.setXYZ(i, mixed.r, mixed.g, mixed.b)
  })
  colors.needsUpdate = true
}

/**
 * The notebook's body as flat-coloured three.js meshes in the kit's coordinates: back cover, spine, pages, the four
 * section tabs and the front cover on a hinge at the spine's front corner. Each face takes the colour the SVG kit gives
 * it, so a closed frame matches the drawing. `resolve` turns a CSS colour expression into one `THREE.Color` can parse.
 */
export function createBody(resolve: (css: string) => string): IsoBody {
  const group = new THREE.Group()
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const solid = ({ geometry, roles }: ReturnType<typeof prism>, parent: THREE.Object3D = group): Solid => {
    const mesh = new THREE.Mesh(geometry, material)
    parent.add(mesh)
    return { mesh, roles }
  }
  const back = solid(prism(roundedPlan({ x: -21, y: -4.2, w: 42, d: 1.4, r: 0 }, 3), 0, H))
  const spine = solid(prism(spineRing(), 0, H))
  // A round knuckle at the hinge, the cover's thickness across: the cover's end turns inside it, so no gap opens.
  const knuckle = solid(prism(circle(PIVOT, KNUCKLE), 0, H))
  const pages = solid(prism(pagesRing(), 1.2, H - 1.2))
  const tabs = TABS.map(() => solid(prism([], 0, 0)))
  for (const tab of tabs) tab.mesh.name = 'tab'
  const hinge = new THREE.Group()
  hinge.position.set(PIVOT[0], PIVOT[1], 0)
  group.add(hinge)
  const front = solid(prism(roundedPlan({ x: -21, y: 2.8, w: 42, d: 1.4, r: 0 }, 3), 0, H, PIVOT), hinge)
  // The elastic where it leaves the front of the cover: over the cover's top edge, and on the inside two short tips at the
  // top and the bottom, as a Moleskine's band is fastened inside. Its run down the front is drawn on the cover in SVG.
  // In world units: the band's left edge sits 34.45 of the cover's 42 units in from its spine edge, at x = -21.
  const BAND = { x: -21 + 34.45, w: 2.6 }
  const wraps = [
    prism(roundedPlan({ x: BAND.x, y: 2.75, w: BAND.w, d: 1.5, r: 0 }, 1), H, H + 0.25, PIVOT),
    prism(roundedPlan({ x: BAND.x, y: 2.6, w: BAND.w, d: 0.2, r: 0 }, 1), H - 3.5, H + 0.25, PIVOT),
    prism(roundedPlan({ x: BAND.x, y: 2.6, w: BAND.w, d: 0.2, r: 0 }, 1), 0, 3.5, PIVOT),
  ].map((part) => solid(part, hinge))
  // The hat stands on the book's body, not on the front cover, so it stays put when the cover opens.
  const hat = hatParts()
  const hatCloth = solid(hat.cone)
  const hatFur = [solid(hat.fur), solid(hat.ball)]
  hatFur[1].mesh.position.set(...hat.tipAt(0))
  for (const part of [hatCloth, ...hatFur]) {
    part.mesh.visible = false
    part.mesh.name = 'hat'
  }
  let open = 0
  let flush = 0
  const paintCover = () => {
    for (const part of [back, spine, knuckle]) paint(part, 0, false, flush)
    paint(front, open, true, flush)
  }
  /** Turns the cover red from the top down, the whole body and its top faces, 0 none to 1 angry. */
  function setFlush(amount: number) {
    flush = amount
    paintCover()
  }

  const palette = (c: string): Palette => ({
    top: new THREE.Color(resolve(`color-mix(in oklch, ${c} 84%, var(--card))`)),
    paper: new THREE.Color(resolve(c)),
    shades: SHADE_MIX.map((n) => new THREE.Color(resolve(`color-mix(in oklch, ${c} ${100 - n}%, var(--deep))`))),
  })

  function setColor(cover: string) {
    // The flush turns the cover toward red, as `flush` in drawing.ts does on the drawn pupil's cover.
    // The flush is a red of its own, a little deepened, never mixed with the cover: mixed, a blue cover turned it purple,
    // and deepened, it still shows on a red cover.
    const coverTones = { ...palette(cover), flushed: palette(FLUSH_RED) }
    for (const part of [back, spine, knuckle, front]) part.palette = coverTones
    pages.palette = palette('var(--card)')
    tabs.forEach((tab, i) => {
      tab.palette = palette(TABS[i])
    })
    for (const part of [pages, ...tabs]) paint(part)
    paintCover()
  }

  let counts: Sections = { facts: 0, guesses: 0, doubts: 0, exam: null }
  let shape: TabShape = 'flag'
  /** The shape of the tabs' outer ends. */
  function setTabShape(next: TabShape) {
    shape = next
    setSections(counts)
  }

  function setSections(sections: Sections) {
    counts = sections
    SECTIONS.forEach((s, i) => {
      const reach = tabLength(s.key, sections)
      const tab = tabs[i]
      tab.mesh.visible = reach > 0.02
      if (!tab.mesh.visible) return
      const end = 21 + (19 + 4.6 + i * 0.9 - 21) * reach
      const y = -1.2 + i * 0.5
      const next = plate(tabOutline(shape, 19, end, 44 - i * 9, 44 - i * 9 + 5.6), y, y + 1)
      tab.mesh.geometry.dispose()
      tab.mesh.geometry = next.geometry
      tab.roles = next.roles
      paint(tab)
    })
  }

  function setOpen(angle: number) {
    open = angle
    hinge.rotation.z = angle
    paint(front, angle, true, flush)
    for (const wrap of wraps) if (wrap.mesh.visible) paint(wrap, angle)
  }

  function coverPlane(): Plane {
    // The cover's outer top-left corner sits KNUCKLE in front of the pivot and turns with it.
    const [c, s] = [Math.cos(open), Math.sin(open)]
    return { origin: [PIVOT[0] - KNUCKLE * s, PIVOT[1] + KNUCKLE * c, H], u: [c, s, 0], v: [0, 0, -1] }
  }

  /**
   * The inside of the front cover, as a plane to write on: read left to right from its free edge toward the hinge, so the
   * writing reads the right way round once the cover is open. 42 units wide and 58 down.
   */
  function insidePlane(): Plane {
    const [c, s] = [Math.cos(open), Math.sin(open)]
    const turn = ([x, y]: Point): Point => [PIVOT[0] + (x - PIVOT[0]) * c - (y - PIVOT[1]) * s, PIVOT[1] + (x - PIVOT[0]) * s + (y - PIVOT[1]) * c]
    const [ox, oy] = turn([21, 2.8])
    return { origin: [ox, oy, H], u: [-c, -s, 0], v: [0, 0, -1] }
  }

  /** Puts the Santa hat on the top of the book, or takes it off. */
  function setHat(on: boolean) {
    for (const part of [hatCloth, ...hatFur]) part.mesh.visible = on
    if (!on) return
    hatCloth.palette = palette('var(--pupil-red)')
    for (const part of hatFur) part.palette = palette('var(--card)')
    for (const part of [hatCloth, ...hatFur]) paint(part)
  }

  /** Bends the hat's soft top sideways, from -1 to 1, its ball following the tip. */
  function swayHat(amount: number) {
    const positions = hatCloth.mesh.geometry.getAttribute('position') as THREE.BufferAttribute
    positions.copyArray(hat.conePositions(amount))
    positions.needsUpdate = true
    hatFur[1].mesh.position.set(...hat.tipAt(amount))
  }

  /** The elastic's wraps over the top edge and inside, in `color`; `null` takes them off. */
  function setElastic(color: string | null) {
    for (const wrap of wraps) {
      wrap.mesh.visible = Boolean(color)
      if (!color) continue
      wrap.palette = palette(color)
      paint(wrap, open)
    }
  }

  function dispose() {
    for (const part of [back, spine, knuckle, pages, front, ...wraps, ...tabs, hatCloth, ...hatFur]) part.mesh.geometry.dispose()
    material.dispose()
  }

  for (const wrap of wraps) wrap.mesh.visible = false
  setColor('var(--pupil)')
  setSections({ facts: 0, guesses: 0, doubts: 0, exam: null })
  return { group, setColor, setSections, setTabShape, setOpen, setFlush, setElastic, setHat, swayHat, coverPlane, insidePlane, dispose }
}
