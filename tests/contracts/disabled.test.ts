import { describe, expect, it } from 'vitest'
import { type Finding, ratchet, read, rules, sources } from './css'

// Test 5. --disabled is the colour of a control that cannot be used, and WCAG 1.4.3 and 1.4.11 exempt only that.
// Used for anything else (a wrong answer, a line on the map, a pending step) it is a mark that carries meaning at
// under 3:1. So every rule that reads var(--disabled) must select only disabled controls: each selector of its list
// has :disabled, [disabled] or [aria-disabled]. A custom property set from --disabled counts as a use, since the
// value goes on to paint something. app/tokens.css defines the token and is not scanned.

const DISABLED = /:disabled\b|\[disabled\]|\[aria-disabled/

function selectors(selector: string) {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < selector.length; i++) {
    if (selector[i] === '(') depth++
    else if (selector[i] === ')') depth--
    else if (selector[i] === ',' && depth === 0) {
      parts.push(selector.slice(start, i))
      start = i + 1
    }
  }
  return [...parts, selector.slice(start)].map((s) => s.trim())
}

function scan(file: string, css: string): Finding[] {
  return rules(css).flatMap((rule) =>
    selectors(rule.selector).every((s) => DISABLED.test(s))
      ? []
      : rule.declarations
          .filter((d) => d.value.includes('var(--disabled)'))
          .map((d) => ({ file, line: d.line, text: `${rule.selector} { ${d.prop}: ${d.value} }` })),
  )
}

describe('--disabled only on disabled controls', () => {
  it('self-check: --disabled on a mark is caught, on a disabled control it is not', () => {
    const css =
      '.wrong {\n  color: var(--disabled);\n}\n.primary:disabled, .x[aria-disabled="true"] {\n  color: var(--disabled);\n}\n.a:disabled, .b {\n  color: var(--disabled);\n}'
    expect(scan('fixture.css', css).map((f) => f.line)).toEqual([2, 8])
  })

  it('disabled-meaning stays within each folder’s bound', () => {
    const findings = sources((p) => p.endsWith('.css') && p !== 'app/tokens.css').flatMap((file) => scan(file, read(file)))
    const fix =
      'A mark that means something (wrong, pending, a line) needs 3:1: use var(--muted) or another token that passes, ' +
      'and keep var(--disabled) for :disabled controls. See docs/design-system/accessibility.md (WCAG 1.4.11).'
    expect(ratchet('disabled-meaning', 'uses of var(--disabled) outside a disabled control', findings, fix).join('\n\n')).toBe('')
  })
})
