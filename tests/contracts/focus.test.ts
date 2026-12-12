import { describe, expect, it } from 'vitest'
import { type Finding, ratchet, read, rules, sources } from './css'

// Test 7. A rule that removes the focus outline puts a visible replacement in the same rule (WCAG 2.4.7). A
// box-shadow alone does not count: Windows' forced-colours mode drops box-shadow, so the focus would vanish there.
// What counts is a border (border, border-color, border-bottom…, not border-radius) or a text-decoration, which
// forced colours keep. `outline: none` in a rule whose replacement sits in another rule is counted too: the reader
// cannot see the pair, and the replacement may not match the same element.

const REMOVES = (d: { prop: string; value: string }) => (d.prop === 'outline' || d.prop === 'outline-style') && /^(none|0)\b/.test(d.value)
const REPLACES = (d: { prop: string; value: string }) =>
  (/^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-(color|width|style))?$/.test(d.prop) && !/^(none|0)$/.test(d.value)) ||
  /^text-decoration(-line)?$/.test(d.prop)

function scan(file: string, css: string): Finding[] {
  return rules(css).flatMap((rule) => {
    const removed = rule.declarations.find(REMOVES)
    if (!removed || rule.declarations.some(REPLACES)) return []
    return [{ file, line: removed.line, text: `${rule.selector} { ${removed.prop}: ${removed.value} }` }]
  })
}

describe('focus outline replaced, not only by box-shadow', () => {
  it('self-check: outline none with only a box-shadow is caught, with a border it is not', () => {
    const css =
      '.field:focus-visible {\n  outline: none;\n  box-shadow: 0 0 0 2px var(--ink);\n}\n.ok:focus-visible {\n  outline: 0;\n  border-color: var(--ink);\n}'
    expect(scan('fixture.css', css).map((f) => f.line)).toEqual([2])
  })

  it('focus-outline stays within each folder’s bound', () => {
    const findings = sources((p) => p.endsWith('.css') && p !== 'app/tokens.css').flatMap((file) => scan(file, read(file)))
    const fix =
      'Keep the outline (app/globals.css gives :focus-visible a 2px var(--ink) outline), or replace it in the same rule with a border ' +
      'or text-decoration, which forced-colours mode keeps. See docs/design-system/accessibility.md (WCAG 2.4.7).'
    expect(ratchet('focus-outline', 'outline removals with no border or underline in the same rule', findings, fix).join('\n\n')).toBe('')
  })
})
