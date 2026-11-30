import type { Sections } from './reactions'
import { createPupilScene, type Pose, type PupilScene } from './scene'

const SIZE = { width: 256, height: 344 }
const cache = new Map<string, string>()
let shared: PupilScene | null = null
let flat = false

/** A flat drawing of the notebook, for a browser that cannot open a WebGL context. */
export const flatStill = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 344"><rect x="48" y="72" width="160" height="220" rx="12" fill="${color}"/><ellipse cx="104" cy="172" rx="8" ry="12" fill="#1c1c1c"/><ellipse cx="152" cy="172" rx="8" ry="12" fill="#1c1c1c"/></svg>`,
  )}`

/**
 * A still image of a pupil, turned `turn` radians from its usual three-quarter pose. Browsers allow only a few WebGL contexts, so the shelf does not open one per
 * notebook: a single hidden scene draws each pupil once and the image is kept until its colour or counts change.
 */
export function stillOf(color: string, sections: Sections, turn = 0): string {
  const key = JSON.stringify([color, sections, turn])
  const cached = cache.get(key)
  if (cached) return cached
  if (flat) return flatStill(color)
  if (!shared) {
    const host = document.createElement('div')
    host.style.cssText = `position:fixed;left:-10000px;top:0;width:${SIZE.width}px;height:${SIZE.height}px`
    host.setAttribute('aria-hidden', 'true')
    document.body.append(host)
    try {
      shared = createPupilScene(host, { color, animate: false, size: SIZE })
    } catch {
      host.remove()
      flat = true
      return flatStill(color)
    }
  }
  shared.setColor(color)
  shared.setSections(sections)
  const image = shared.capture(turn)
  cache.set(key, image)
  return image
}

/**
 * Draws a pupil into `target` with its face in `pose`, by the same shared scene, so a row of pupils can blink and look around
 * with one WebGL context. False when there is no scene to draw with: the still stays.
 */
export function paintStill(target: HTMLCanvasElement, color: string, sections: Sections, turn: number, pose: Pose): boolean {
  if (!shared) return false
  shared.setColor(color)
  shared.setSections(sections)
  shared.paint(target, turn, pose)
  return true
}
