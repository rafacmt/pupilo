import stationery from '../stationery/Stationery.module.css'
import { BARE, pupilMarkup, type Seal, type Worn } from './drawing'
import { EXPRESSIONS, type Expression, NEUTRAL, type Sections } from './reactions'

const cache = new Map<string, string>()
/** How far the Christmas hat rises above the notebook's 128 by 172 box. */
const HAT_HEADROOM = 18

/**
 * A still image of a pupil, as an SVG data URL, for places that need an image such as the diploma's canvas. An image
 * cannot read the page's variables or the page's theme, so the colours it uses are resolved from the tokens in the
 * current theme and written into it. `worn` and `expression` draw it wearing its items and with a face, such as a
 * pupil asleep or whistling on the shelf. With the hat on, the image is taller, with room above the notebook.
 */
export function stillOf(color: string, sections: Sections, seals: Seal[] = [], worn: Worn = BARE, expression: Expression = 'attentive'): string {
  const body = pupilMarkup(sections, seals, { ...NEUTRAL, ...EXPRESSIONS[expression] }, 0, worn)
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
  const key = JSON.stringify([vars, sections, seals, worn, expression])
  const cached = cache.get(key)
  if (cached) return cached
  const top = worn.hat ? HAT_HEADROOM : 0
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${-top} 128 ${172 + top}" width="256" height="${(172 + top) * 2}" style="${vars}">${body}</svg>`
  const image = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  cache.set(key, image)
  return image
}
