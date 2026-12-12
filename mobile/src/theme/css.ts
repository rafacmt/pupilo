// The few CSS colour functions the web's tokens and drawings use, evaluated to plain colours, since React Native and
// react-native-svg read none of them. Shared by scripts/tokens.ts, which runs in Node, and by the app.

type Rgba = [number, number, number, number]
type Lch = { L: number; C: number; H: number | null }

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

// sRGB <-> OKLCH, after Björn Ottosson's OKLab and CSS Color 4.
function oklch([r, g, b]: Rgba): Lch {
  const [lr, lg, lb] = [r, g, b].map((c) => toLinear(c / 255))
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const C = Math.hypot(A, B)
  // A hue is powerless on a grey: CSS then takes the other colour's hue.
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C, H: C < 1e-4 ? null : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 }
}

function fromOklch({ L, C, H }: Lch): [number, number, number] {
  const h = ((H ?? 0) * Math.PI) / 180
  const A = C * Math.cos(h)
  const B = C * Math.sin(h)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  const [r, g, b] = linear.map((c) => Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255))
  return [r, g, b]
}

/** A colour as [r, g, b, alpha]: #rgb, #rrggbb, rgb() in either syntax, or transparent. */
function parseColor(text: string): Rgba {
  if (text === 'transparent') return [0, 0, 0, 0]
  const hex = text.match(/^#([\da-f]{3}|[\da-f]{6})$/i)
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1]
    return [Number.parseInt(h.slice(0, 2), 16), Number.parseInt(h.slice(2, 4), 16), Number.parseInt(h.slice(4, 6), 16), 1]
  }
  const rgb = text.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/)
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), rgb[4] === undefined ? 1 : Number(rgb[4])]
  throw new Error(`Not a colour: ${text}`)
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0')
/** A colour as React Native takes it: #rrggbb when opaque, rgba() otherwise. */
const formatColor = ([r, g, b, a]: Rgba) => (a === 1 ? `#${hex2(r)}${hex2(g)}${hex2(b)}` : `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`)

/** color-mix(in oklch, a p, b) with p from 0 to 1: the shorter hue arc, and alpha mixed as CSS does. */
export function mixOklch(a: string, b: string, p: number): string {
  const [ca, cb] = [parseColor(a), parseColor(b)]
  const alpha = ca[3] * p + cb[3] * (1 - p)
  if (ca[3] === 0) return formatColor([cb[0], cb[1], cb[2], alpha])
  if (cb[3] === 0) return formatColor([ca[0], ca[1], ca[2], alpha])
  const [x, y] = [oklch(ca), oklch(cb)]
  let H = x.H ?? y.H
  if (x.H !== null && y.H !== null) {
    let d = y.H - x.H
    if (d > 180) d -= 360
    if (d < -180) d += 360
    H = x.H + d * (1 - p)
  }
  return formatColor([...fromOklch({ L: x.L * p + y.L * (1 - p), C: x.C * p + y.C * (1 - p), H }), alpha])
}

/** The arguments of the call whose "(" is at `open`, split on top-level commas, and the index after its ")". */
function args(text: string, open: number) {
  const parts: string[] = []
  let depth = 0
  let from = open + 1
  for (let i = open; i < text.length; i++) {
    const c = text[i]
    if (c === '(') depth++
    else if (c === ')' && --depth === 0) return { parts: [...parts, text.slice(from, i).trim()], end: i + 1 }
    else if (c === ',' && depth === 1) {
      parts.push(text.slice(from, i).trim())
      from = i + 1
    }
  }
  throw new Error(`Unbalanced parentheses in ${text.slice(open, open + 80)}`)
}

/**
 * `text` with every light-dark(), var() and color-mix(in oklch, …) replaced by its value for `scheme`, and rgb() with a
 * slash written as rgba(). `lookup` gives a variable's value by name, without the dashes.
 */
export function evaluate(text: string, lookup: (name: string) => string, scheme: 'light' | 'dark' = 'light'): string {
  let out = ''
  let i = 0
  const re = /(light-dark|var|color-mix)\(/g
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const { parts, end } = args(text, m.index + m[1].length)
    out += text.slice(i, m.index)
    if (m[1] === 'var') out += lookup(parts[0].replace(/^--/, ''))
    else if (m[1] === 'light-dark') out += evaluate(parts[scheme === 'light' ? 0 : 1], lookup, scheme)
    else {
      const [a, share] = evaluate(parts[1], lookup, scheme).split(/\s+(?=[\d.]+%$)/)
      if (parts[0] !== 'in oklch' || !share) throw new Error(`Only color-mix(in oklch, a p%, b) is read: ${parts.join(', ')}`)
      out += mixOklch(a, evaluate(parts[2], lookup, scheme), Number.parseFloat(share) / 100)
    }
    i = end
    re.lastIndex = end
  }
  out += text.slice(i)
  return out.replace(/rgb\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\/\s*([\d.]+)\s*\)/g, (_, r, g, b, a) => formatColor([+r, +g, +b, +a]))
}
