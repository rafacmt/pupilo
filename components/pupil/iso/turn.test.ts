import { Group, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createBody } from './body'
import { planeMatrix } from './projection'
import { coast, orient, printedPlane } from './turn'

it('carries the face around the same pivot as the mesh, including after a complete turn', () => {
  const body = createBody(() => '#000000')
  const plane = body.coverPlane()
  orient(body.group, Math.PI, 0)
  expect(printedPlane(body.group, plane).u[0]).toBeCloseTo(-1)
  orient(body.group, 2 * Math.PI, 0)
  expect(planeMatrix(printedPlane(body.group, plane))).toBe(planeMatrix(plane))
  body.dispose()
  const group = new Group()
  orient(group, 2, 0.4)
  expect(new Vector3(0, 0, 29).applyMatrix4(group.matrix).distanceTo(new Vector3(0, 0, 29))).toBeCloseTo(0)
})
it('keeps throw distance independent of frame rate', () => {
  const start = coast(0.15, 10)
  const end = coast(start.speed, 20)
  expect(start.delta + end.delta).toBeCloseTo(coast(0.15, 30).delta)
  expect(end.speed).toBeCloseTo(coast(0.15, 30).speed)
})
