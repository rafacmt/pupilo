import { pupilMarkup } from '../../../components/pupil/drawing'
import { EXPRESSIONS, type Expression, NEUTRAL } from '../../../components/pupil/reactions'
import { type PupilRecord, sectionsOf } from '../../../lib/pupils'
import { evaluate } from '../theme/css'
import type { Tokens } from '../theme/tokens'

const camel = (name: string) => name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()) as keyof Tokens

/**
 * `markup` with its CSS variables resolved as the browser would: a group's `style="--name:…"` holds for its children,
 * so the cover and the tabs take the pupil's and the sections' colours. react-native-svg reads no variables.
 * ponytail: an element blurred with CSS `filter` (the halo behind the notebook) is dropped, since react-native-svg
 * only takes filter="url(#…)"; an feGaussianBlur filter can bring it back.
 */
function cascade(markup: string, root: (name: string) => string): string {
  const scopes = [root]
  return markup.replace(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g, (tag, close: string, name: string, rest: string, self: string) => {
    if (close) {
      scopes.pop()
      return tag
    }
    const parent = scopes[scopes.length - 1]
    let lookup = parent
    let attributes = rest
    const style = rest.match(/style="([^"]*)"/)
    if (style) {
      if (/(^|;)\s*filter:/.test(style[1])) {
        if (self) return ''
        scopes.push(parent)
        return `<${name}>`
      }
      const own: Record<string, string> = {}
      const kept: string[] = []
      for (const declaration of style[1].split(';')) {
        const custom = declaration.match(/^\s*--([\w-]+)\s*:([\s\S]*)$/)
        if (custom) own[custom[1]] = custom[2].trim()
        else if (declaration.trim()) kept.push(declaration)
      }
      if (Object.keys(own).length) {
        const done: Record<string, string> = {}
        const scoped = (n: string): string => {
          if (!(n in own)) return parent(n)
          if (!(n in done)) done[n] = evaluate(own[n], (k) => (k === n ? parent(k) : scoped(k)))
          return done[n]
        }
        lookup = scoped
        attributes = rest.replace(style[0], kept.length ? `style="${kept.join(';')}"` : '')
      }
    }
    if (!self) scopes.push(lookup)
    return `<${name}${evaluate(attributes, lookup)}${self}>`
  })
}

/**
 * A pupil as the web's drawn notebook, from the same geometry (components/pupil/drawing.ts), as one SVG document with
 * every colour written in from the tokens, as `stillOf` does on the web; --pupil is the pupil's cover colour.
 */
export function pupilSvg(pupil: PupilRecord, t: Tokens, expression: Expression = 'attentive'): string {
  const body = pupilMarkup(sectionsOf(pupil), [], { ...NEUTRAL, ...EXPRESSIONS[expression] })
  const themed = cascade(body, (name) => {
    const value = t[camel(name === 'pupil' ? `pupil-${pupil.color}` : name)]
    if (value === undefined) throw new Error(`No token for --${name}`)
    return String(value)
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 172">${themed}</svg>`
}
