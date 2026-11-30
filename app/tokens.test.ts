import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// The text pairs of "Contrast" in docs/design-system.md, measured from the token values in both themes.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')
const rootBlock = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? ''
const root = Object.fromEntries([...rootBlock.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
const onPupil = (color: string) => css.match(new RegExp(`\\[data-pupil='${color}'\\][^}]*--on-pupil:\\s*([^;]+);`))?.[1] ?? '#1c1c1c'

type Rgba = [number, number, number, number]
type Theme = 0 | 1

function color(value: string, theme: Theme): Rgba {
  const v = value.trim()
  const pair = v.match(/^light-dark\((.+?),\s*(.+)\)$/)
  if (pair) return color(pair[1 + theme], theme)
  const ref = v.match(/^var\((--[\w-]+)\)$/)
  if (ref) return color(root[ref[1]], theme)
  const fade = v.match(/^color-mix\(in srgb, (.+) (\d+)%, transparent\)$/)
  if (fade) {
    const [r, g, b, a] = color(fade[1], theme)
    return [r, g, b, (a * Number(fade[2])) / 100]
  }
  const hex = v.match(/^#([\da-f]+)$/i)
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1]
    return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16)).concat(1) as Rgba
  }
  const rgb = v.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/)
  if (rgb) return rgb.slice(1).map(Number) as Rgba
  throw new Error(`Unreadable colour: ${v}`)
}

/** Lays each layer over the one below it, from the bottom up, starting on an opaque colour. */
const stack = (...layers: Rgba[]) =>
  layers.reduce((under, [r, g, b, a]) => [r * a + under[0] * (1 - a), g * a + under[1] * (1 - a), b * a + under[2] * (1 - a), 1])

const luminance = ([r, g, b]: Rgba) =>
  [r, g, b]
    .map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)

/** WCAG 2 contrast of `text` over a background made of `layers`, bottom first. */
function ratio(text: string, layers: string[], theme: Theme) {
  const back = stack(...layers.map((l) => color(l, theme)))
  const [a, b] = [luminance(stack(back, color(text, theme))), luminance(back)].sort((x, y) => y - x)
  return (a + 0.05) / (b + 0.05)
}

const pupils = Object.keys(root)
  .filter((k) => k.startsWith('--pupil-') && k !== '--pupil-tint')
  .map((k) => k.slice('--pupil-'.length))

const pairs: [string, string, string[]][] = [
  ['ink on page', 'var(--ink)', ['var(--page)']],
  ['ink on surface', 'var(--ink)', ['var(--surface)']],
  ['muted on page', 'var(--muted)', ['var(--page)']],
  ['muted on surface', 'var(--muted)', ['var(--surface)']],
  ['muted on subtle over surface', 'var(--muted)', ['var(--surface)', 'var(--subtle)']],
  ['muted on fill over page', 'var(--muted)', ['var(--page)', 'var(--fill)']],
  ['muted on the shelf', 'var(--muted)', ['var(--shelf)']],
  ['muted on danger-soft', 'var(--muted)', ['var(--danger-soft)']],
  ['primary button label', 'var(--on-primary)', ['var(--primary)']],
  ['danger on danger-soft', 'var(--danger)', ['var(--danger-soft)']],
  ['danger on surface', 'var(--danger)', ['var(--surface)']],
  ...pupils.map((p): [string, string, string[]] => [`button label on ${p}`, onPupil(p), [`var(--pupil-${p})`]]),
]

describe('text contrast of the tokens', () => {
  for (const [theme, name] of [
    [0, 'light'],
    [1, 'dark'],
  ] as const) {
    it.each(pairs)(`%s meets 4.5:1 (${name})`, (_, text, layers) => {
      expect(ratio(text, layers, theme)).toBeGreaterThanOrEqual(4.5)
    })
  }

  it('reads every pupil colour', () => {
    expect(pupils).toHaveLength(8)
  })
})
