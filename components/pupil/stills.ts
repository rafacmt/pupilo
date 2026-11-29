import type { Sections } from './reactions'
import { createPupilScene, type PupilScene, type Seal } from './scene'

const SIZE = { width: 256, height: 344 }
const cache = new Map<string, string>()
let shared: PupilScene | null = null

/**
 * A still image of a pupil. Browsers allow only a few WebGL contexts, so the shelf does not open one per
 * notebook: a single hidden scene draws each pupil once and the image is kept until its colour or counts change.
 */
export function stillOf(color: string, sections: Sections, seals: Seal[] = []): string {
  const key = JSON.stringify([color, sections, seals])
  const cached = cache.get(key)
  if (cached) return cached
  if (!shared) {
    const host = document.createElement('div')
    host.style.cssText = `position:fixed;left:-10000px;top:0;width:${SIZE.width}px;height:${SIZE.height}px`
    host.setAttribute('aria-hidden', 'true')
    document.body.append(host)
    shared = createPupilScene(host, { color, animate: false, size: SIZE })
  }
  shared.setColor(color)
  shared.setSections(sections)
  shared.setSeals(seals)
  const image = shared.capture()
  cache.set(key, image)
  return image
}
