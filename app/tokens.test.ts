import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')
const INK = '#1d1f27'
const WHITE = '#ffffff'

/** WCAG relative luminance and contrast ratio of two hex colours. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('the text on a verdict fill', () => {
  const pair = (name: string) => css.match(new RegExp(`--${name}: light-dark\\((#[0-9a-f]{3,6}), (#[0-9a-f]{3,6})\\)`))?.slice(1) ?? []
  const [light, dark] = pair('on-verdict').map((hex) => (hex === '#fff' ? WHITE : hex))

  it.each(['success', 'danger'])('reads better than the other choice on %s in both themes', (name) => {
    const [onLight, onDark] = pair(name)
    for (const [fill, text] of [
      [onLight, light],
      [onDark, dark],
    ]) {
      const other = text === WHITE ? INK : WHITE
      expect(contrast(fill, text)).toBeGreaterThan(contrast(fill, other))
    }
  })
})

describe('the text on a pupil-coloured fill', () => {
  const colours = [...css.matchAll(/--pupil-(\w+): (#[0-9a-f]{6});/g)].map(([, name, hex]) => ({ name, hex }))

  it.each(colours)('is black or white, whichever reads better on $name', ({ name, hex }) => {
    const white = new RegExp(`\\[data-pupil='${name}'\\][^}]*--on-pupil: #fff;`).test(css)
    const best = contrast(hex, WHITE) > contrast(hex, INK) ? 'white' : 'ink'
    expect(white ? 'white' : 'ink').toBe(best)
  })
})
