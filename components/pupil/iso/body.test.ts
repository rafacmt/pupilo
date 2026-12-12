import { Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { TAB_SHAPES } from '../../../lib/badges'
import { LIVE } from '../../stationery/figures'
import { createBody } from './body'
import { FRAME, isoCamera, MARGIN, planeMatrix, toScreen } from './projection'

it('keeps the printed face on the cover through a full opening and closing', () => {
  const book = createBody(() => '#5588cc')
  const camera = isoCamera()
  for (const angle of [0, 0.5, 1.6, 2.8, 0]) {
    book.setOpen(angle)
    const plane = book.coverPlane()
    if (!angle) expect(planeMatrix(plane)).toBe(LIVE.plane)
    const point = new Vector3(...plane.origin).project(camera)
    const [x, y] = toScreen(plane.origin)
    expect(((point.x + 1) * FRAME.width) / 2 - MARGIN).toBeCloseTo(x)
    expect(((1 - point.y) * FRAME.height) / 2 - MARGIN).toBeCloseTo(y)
    expect(new Vector3(...plane.u).dot(new Vector3(...book.insidePlane().u))).toBeCloseTo(-1)
  }
  book.dispose()
})

it('rebuilds the four tab shapes without losing progress or leaving invalid vertices', () => {
  const book = createBody(() => '#dddddd')
  const tabs = book.group.children.filter((m) => m.name === 'tab')
  book.setSections({ facts: 1, guesses: 0, doubts: 0, exam: null })
  expect(tabs.filter((t) => t.visible)).toHaveLength(1)
  for (const { value } of TAB_SHAPES) {
    book.setTabShape(value)
    expect(tabs[0].visible).toBe(true)
    book.setHat(true)
    book.swayHat(0.75)
    book.setElastic('#334455')
    book.setFlush(1)
    book.group.traverseVisible((m) => {
      if (m instanceof Mesh) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
    })
  }
  book.dispose()
})
