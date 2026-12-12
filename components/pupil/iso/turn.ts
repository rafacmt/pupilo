import { type Group, Vector3 } from 'three'
import type { Plane } from './projection'

/** Turn around the middle of the spine height. Transform the SVG axes as directions, without translation. */
export function orient(group: Group, yaw: number, tilt: number) {
  group.rotation.set(tilt, 0, yaw, 'XYZ')
  group.position.set(0, 0, -29).applyQuaternion(group.quaternion)
  group.position.z += 29
  group.updateMatrix()
}

export function printedPlane(group: Group, plane: Plane): Plane {
  return {
    origin: new Vector3(...plane.origin).applyMatrix4(group.matrix).toArray(),
    u: new Vector3(...plane.u).applyQuaternion(group.quaternion).toArray(),
    v: new Vector3(...plane.v).applyQuaternion(group.quaternion).toArray(),
  }
}

/** Integrate the decay over elapsed time so the throw travels equally far on slow and fast screens. */
export function coast(speed: number, ms: number) {
  const decay = 0.94 ** (ms * 0.06)
  return { speed: speed * decay, delta: (speed * (1 - decay)) / 0.06 }
}
