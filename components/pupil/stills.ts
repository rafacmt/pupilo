import stationery from '../stationery/Stationery.module.css'
import { pupilMarkup, type Seal } from './drawing'
import { NEUTRAL, type Sections } from './reactions'

const cache = new Map<string, string>()

/**
 * A still image of a pupil, as an SVG data URL, for places that need an image such as the diploma's canvas. An image
 * cannot read the page's variables or the page's theme, so the colours it uses are resolved from the tokens in the
 * current theme and written into it.
 */
export function stillOf(color: string, sections: Sections, seals: Seal[] = []): string {
  const body = pupilMarkup(sections, seals, { ...NEUTRAL })
  const probe = document.createElement('span')
  probe.className = stationery.figure
  document.body.append(probe)
  const resolved = (name: string) => {
    const value = getComputedStyle(probe).getPropertyValue(`--${name}`).trim()
    if (/^[\d.]+(px)?$/.test(value)) return value
    probe.style.color = name === 'pupil' ? color : `var(--${name})`
    return getComputedStyle(probe).color
  }
  const names = [...new Set([...body.matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]))]
  const vars = names.map((name) => `--${name}:${resolved(name)}`).join(';')
  probe.remove()
  const key = JSON.stringify([vars, sections, seals])
  const cached = cache.get(key)
  if (cached) return cached
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 172" width="256" height="344" style="${vars}">${body}</svg>`
  const image = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  cache.set(key, image)
  return image
}
