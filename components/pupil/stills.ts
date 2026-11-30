import { BARE, type Worn } from '../../lib/achievements'
import type { Sections } from './reactions'
import { createPupilScene, type Pose, type PupilScene } from './scene'

/** The turn that shows the back cover at the same angle the front is usually shown. */
export const BACK = Math.PI + 0.8

const SIZE = { width: 256, height: 344 }
const cache = new Map<string, string>()
let shared: PupilScene | null = null
let flat = false

/** A flat drawing of the notebook, for a browser that cannot open a WebGL context. */
export const flatStill = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 344"><rect x="48" y="72" width="160" height="220" rx="12" fill="${color}"/><ellipse cx="104" cy="172" rx="8" ry="12" fill="#1c1c1c"/><ellipse cx="152" cy="172" rx="8" ry="12" fill="#1c1c1c"/></svg>`,
  )}`

/** The hidden scene every still is drawn in, opened on first use; `null` where the browser cannot open a WebGL context. */
function sharedScene(color: string): PupilScene | null {
  if (flat) return null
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
      return null
    }
  }
  return shared
}

/**
 * A still image of a pupil, turned `turn` radians from its usual pose. Browsers allow only a few WebGL contexts, so
 * the shelf does not open one per notebook: a single hidden scene draws each pupil once and the image is kept until
 * its colour, counts or accessories change.
 */
export function stillOf(color: string, sections: Sections, worn: Worn = BARE, turn = 0): string {
  const key = JSON.stringify([color, sections, worn, turn])
  const cached = cache.get(key)
  if (cached) return cached
  const scene = sharedScene(color)
  if (!scene) return flatStill(color)
  scene.setColor(color)
  scene.setSections(sections)
  scene.setAccessories(worn)
  const image = turn ? scene.render(turn).toDataURL('image/png') : scene.capture()
  cache.set(key, image)
  return image
}

/**
 * Draws a pupil turned `turn` radians from its usual pose into `target`, from the same hidden scene, at once: for a
 * notebook that turns on screen. With a `pose` its face is set from it, so a row of pupils can blink and look around with
 * one WebGL context. Says whether it could; without WebGL the caller shows the flat drawing.
 */
export function paintStill(target: HTMLCanvasElement, color: string, sections: Sections, turn: number, worn: Worn = BARE, pose?: Pose): boolean {
  const scene = sharedScene(color)
  const context = target.getContext('2d')
  if (!scene || !context) return false
  scene.setColor(color)
  scene.setSections(sections)
  scene.setAccessories(worn)
  const frame = scene.render(turn, pose, target.parentElement)
  context.clearRect(0, 0, target.width, target.height)
  context.drawImage(frame, 0, 0, target.width, target.height)
  return true
}
