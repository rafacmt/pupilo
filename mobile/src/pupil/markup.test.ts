import { describe, expect, it } from 'vitest'
import { EXPRESSIONS, type Expression } from '../../../components/pupil/reactions'
import { EXAMPLES } from '../../../lib/examples'
import { type Tokens, tokens } from '../theme/tokens'
import { pupilSvg } from './markup'

describe('pupilSvg', () => {
  it.each(['light', 'dark'] as const)('resolves every variable and colour function in %s', (scheme) => {
    for (const pupil of EXAMPLES.pt) {
      const svg = pupilSvg(pupil, tokens[scheme])
      expect(svg).not.toMatch(/var\(|--[\w-]+:|light-dark\(|color-mix\(|filter:/)
    }
    for (const expression of Object.keys(EXPRESSIONS) as Expression[])
      expect(pupilSvg(EXAMPLES.pt[0], tokens[scheme], expression)).not.toMatch(/var\(|--[\w-]+:|light-dark\(|color-mix\(|filter:/)
  })

  it('paints the cover in the pupil colour, set on the cover group only', () => {
    for (const pupil of EXAMPLES.pt) {
      const cover = tokens.light[`pupil${pupil.color[0].toUpperCase()}${pupil.color.slice(1)}` as keyof Tokens]
      expect(pupilSvg(pupil, tokens.light)).toContain(`fill:${cover}`)
    }
  })
})
