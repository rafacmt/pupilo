import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read, rules } from './css'

// Test 2. Contrast computed from app/tokens.css, in five scopes: the light theme, the dark theme (the second value of
// each light-dark()), high contrast (:root[data-contrast="high"] over the root, in both themes), the .stage scope (its
// fixed values over the root) and each pupil colour scope ([data-pupil='…'], in both themes). The colours are worked
// out here, color-mix(in oklch, …) included, so the test needs no browser.
//
// Which pairs, and why:
// - Text, 4.5:1 (WCAG 1.4.3): --ink and --muted on every background text sits on (--page, --surface, --subtle,
//   --page-dim, and --pupil-tint in a pupil scope); --on-primary on --primary (buttons); --on-bubble-me on
//   --bubble-me and --on-pupil-bubble on --pupil-bubble (speech bubbles); --success and --danger on --page and
//   --surface, --danger on --danger-soft (messages); --on-section on the four section colours (labels).
// - Marks that carry meaning, 3:1 (WCAG 1.4.11): --disabled on --page, --surface and --subtle. Disabled controls
//   are exempt, but --disabled also draws a wrong answer and the map's lines (plan finding 4; test 5 keeps it off
//   anything but disabled controls). --field-border on the same three: the edge of a text field is what shows where
//   to type (plan finding 7). --muted as an icon colour is covered by its text pair.
// - Not checked: --border, --hover and --scrim are translucent and decorative (a card's edge, a hover fill, a
//   backdrop); no information rests on them alone. The pupil colours themselves on --page are a notebook's cover,
//   not a mark. --shelf, --wood and --examiner-* are decoration beside text that carries the name.
//
// KNOWN lists the pairs that fail today. It may only shrink: a listed pair that now passes fails until it is removed.

const KNOWN: string[] = JSON.parse(readFileSync(join(ROOT, 'tests/contracts/contrast.known.json'), 'utf8'))

type RGB = [number, number, number]
type Vars = Map<string, string>

// --- sRGB and OKLCH. Formulas from Björn Ottosson, "A perceptual color space for image processing" (2020), and
// CSS Color 4 for the hue rules of color-mix. The mixed colour is clipped to sRGB; browsers map the gamut more
// gently, which differs only for colours far outside sRGB, and no token here is.

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function oklch([r, g, b]: RGB): [number, number, number] {
  const [R, G, B] = [r, g, b].map(toLinear)
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(a, bb), ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360]
}

function fromOklch([L, C, h]: [number, number, number]): RGB {
  const a = C * Math.cos((h * Math.PI) / 180)
  const b = C * Math.sin((h * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  return lin.map((c) => Math.min(1, Math.max(0, toGamma(c)))) as RGB
}

/** color-mix(in oklch, a p, b) with p the weight of a. A hue with no chroma is missing and takes the other's. */
function mix(a: RGB, b: RGB, p: number): RGB {
  const [L1, C1, h1] = oklch(a)
  const [L2, C2, h2] = oklch(b)
  const none = 1e-4
  let [x, y] = [C1 < none ? h2 : h1, C2 < none ? h1 : h2]
  if (y - x > 180) x += 360
  else if (x - y > 180) y += 360
  return fromOklch([L1 * p + L2 * (1 - p), C1 * p + C2 * (1 - p), (x * p + y * (1 - p)) % 360])
}

// --- Evaluating a token value: hex, var(), light-dark() and color-mix(in oklch, …). Nothing else appears in the
// colours checked; anything else throws, so a new syntax in tokens.css shows up here rather than passing.

function args(inner: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '(') depth++
    else if (inner[i] === ')') depth--
    else if (inner[i] === ',' && depth === 0) {
      out.push(inner.slice(start, i).trim())
      start = i + 1
    }
  }
  return [...out, inner.slice(start).trim()]
}

function evaluate(value: string, vars: Vars, dark: boolean): RGB {
  const v = value.trim()
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1]
    return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255) as RGB
  }
  const call = v.match(/^([a-z-]+)\(([\s\S]*)\)$/)
  if (!call) throw new Error(`Cannot evaluate colour "${v}"`)
  const [, fn, inner] = call
  const parts = args(inner)
  if (fn === 'var') {
    const token = vars.get(parts[0])
    if (token === undefined) throw new Error(`Unknown token ${parts[0]}`)
    return evaluate(token, vars, dark)
  }
  if (fn === 'light-dark') return evaluate(parts[dark ? 1 : 0], vars, dark)
  if (fn === 'color-mix' && parts[0] === 'in oklch') {
    const [[a, pa], [b, pb]] = parts.slice(1).map((p) => {
      const m = p.match(/^([\s\S]*?)\s+(\d+(?:\.\d+)?)%$/)
      return m ? [m[1], Number(m[2]) / 100] : [p, undefined]
    }) as [string, number | undefined][]
    const p = pa ?? (pb === undefined ? 0.5 : 1 - pb)
    return mix(evaluate(a, vars, dark), evaluate(b, vars, dark), p)
  }
  throw new Error(`Cannot evaluate colour "${v}"`)
}

const luminance = (c: RGB) => {
  const [r, g, b] = c.map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(a: RGB, b: RGB) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// --- The scopes, read from app/tokens.css.

const sheet = rules(read('app/tokens.css')).filter((r) => r.atRules.length === 0)
const block = (selector: string): Vars => {
  const rule = sheet.find((r) => r.selector === selector)
  if (!rule) throw new Error(`app/tokens.css has no ${selector} rule`)
  return new Map(rule.declarations.map((d) => [d.prop, d.value]))
}
const root = block(':root')
const PUPILS = sheet.flatMap((r) => r.selector.match(/^\[data-pupil='(\w+)'\]$/)?.[1] ?? [])

const TEXT = 4.5
const MARK = 3
type Pair = { fg: string; bg: string; min: number }
const text = (fgs: string[], bgs: string[]): Pair[] => fgs.flatMap((fg) => bgs.map((bg) => ({ fg, bg, min: TEXT })))
const marks = (fgs: string[], bgs: string[]): Pair[] => fgs.flatMap((fg) => bgs.map((bg) => ({ fg, bg, min: MARK })))

const COMMON: Pair[] = [
  ...text(['--ink', '--muted'], ['--page', '--surface', '--subtle']),
  ...text(['--on-primary'], ['--primary']),
  ...text(['--on-bubble-me'], ['--bubble-me']),
  ...text(['--success', '--danger'], ['--page', '--surface']),
  ...marks(['--disabled', '--field-border'], ['--page', '--surface', '--subtle']),
]
const THEMED: Pair[] = [
  ...COMMON,
  ...text(['--ink', '--muted'], ['--page-dim']),
  ...text(['--danger'], ['--danger-soft']),
  ...text(['--on-section'], ['--section-facts', '--section-guesses', '--section-doubts', '--section-exam']),
]
const PUPIL: Pair[] = [
  ...text(['--on-primary'], ['--primary']),
  ...text(['--on-pupil-bubble'], ['--pupil-bubble']),
  ...text(['--ink', '--muted'], ['--pupil-tint']),
]

const scopes: { name: string; vars: Vars; dark: boolean; pairs: Pair[] }[] = [
  { name: 'light', vars: root, dark: false, pairs: THEMED },
  { name: 'dark', vars: root, dark: true, pairs: THEMED },
  // "Contraste: Alto" on the preferences page.
  ...[false, true].map((dark) => ({
    name: `high ${dark ? 'dark' : 'light'}`,
    vars: new Map([...root, ...block(':root[data-contrast="high"]')]),
    dark,
    pairs: THEMED,
  })),
  // .stage sets its own fixed colours, the same in both themes.
  { name: 'stage', vars: new Map([...root, ...block('.stage')]), dark: true, pairs: COMMON },
  ...PUPILS.flatMap((pupil) =>
    [false, true].map((dark) => ({
      name: `pupil ${pupil} ${dark ? 'dark' : 'light'}`,
      vars: new Map([...root, ...block('[data-pupil]'), ...block(`[data-pupil='${pupil}']`)]),
      dark,
      pairs: PUPIL,
    })),
  ),
]

const results = scopes.flatMap(({ name, vars, dark, pairs }) =>
  pairs.map(({ fg, bg, min }) => {
    const value = ratio(evaluate(`var(${fg})`, vars, dark), evaluate(`var(${bg})`, vars, dark))
    return { id: `${name}: ${fg} on ${bg}`, value, min }
  }),
)

describe('contrast of the tokens', () => {
  it('self-check: the colour maths matches known values', () => {
    expect(ratio([0, 0, 0], [1, 1, 1])).toBeCloseTo(21, 5)
    const [L, C, h] = oklch([1, 0, 0])
    expect([L, C, h].map((n) => Number(n.toFixed(3)))).toEqual([0.628, 0.258, 29.234])
    const teal = evaluate('#4f8f8b', new Map(), false)
    for (const [i, c] of fromOklch(oklch(teal)).entries()) expect(c).toBeCloseTo(teal[i], 6)
    // A mix with white keeps the colour's hue: the hue of white is missing, not 0.
    expect(oklch(evaluate('color-mix(in oklch, #4f8f8b 50%, #fff)', new Map(), false))[2]).toBeCloseTo(oklch(teal)[2], 2)
    // A pair under its minimum is reported.
    expect(ratio(evaluate('#9a9fac', new Map(), false), [1, 1, 1])).toBeLessThan(MARK)
  })

  it('every pair meets its minimum, except the known failures', () => {
    const failing = results.filter((r) => r.value < r.min)
    const fresh = failing
      .filter((r) => !KNOWN.includes(r.id))
      .map(
        (r) =>
          `${r.id} is ${r.value.toFixed(2)}:1, under ${r.min}:1. Change the token in app/tokens.css so the pair passes ` +
          '(text 4.5:1, WCAG 1.4.3; marks 3:1, WCAG 1.4.11). See docs/design-system/accessibility.md.',
      )
    const fixed = KNOWN.filter((id) => !failing.some((r) => r.id === id)).map(
      (id) => `"${id}" now passes (or no longer exists). Good: remove it from tests/contracts/contrast.known.json so it cannot fail again unnoticed.`,
    )
    expect([...fresh, ...fixed].join('\n')).toBe('')
  })
})
