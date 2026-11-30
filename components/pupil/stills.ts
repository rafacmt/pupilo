import type { Sections } from './reactions'
import { createPupilScene, type PupilScene } from './scene'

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
 * A still image of a pupil. Browsers allow only a few WebGL contexts, so the shelf does not open one per
 * notebook: a single hidden scene draws each pupil once and the image is kept until its colour or counts change.
 */
export function stillOf(color: string, sections: Sections): string {
  const key = JSON.stringify([color, sections])
  const cached = cache.get(key)
  if (cached) return cached
  const scene = sharedScene(color)
  if (!scene) return flatStill(color)
  scene.setColor(color)
  scene.setSections(sections)
  const image = scene.capture()
  cache.set(key, image)
  return image
}

/**
 * Draws a pupil turned `turn` radians from its usual pose into `target`, from the same hidden scene, at once: for a
 * notebook that turns on screen. Says whether it could; without WebGL the caller shows the flat drawing.
 */
export function paintStill(target: HTMLCanvasElement, color: string, sections: Sections, turn: number): boolean {
  const scene = sharedScene(color)
  const context = target.getContext('2d')
  if (!scene || !context) return false
  scene.setColor(color)
  scene.setSections(sections)
  const frame = scene.render(turn)
  context.clearRect(0, 0, target.width, target.height)
  context.drawImage(frame, 0, 0, target.width, target.height)
  return true
}
