import { describe, expect, it } from 'vitest'
import { type Finding, ratchet, read, rules, sources } from './css'

// Test 1. A value a token covers, written raw in a stylesheet. app/tokens.css is where the values live, so it is
// not scanned; every other .css under app/ and components/ is, app/globals.css included.
// A token reference counts as a token whatever surrounds it: calc(var(--space-2) * -1) is fine, -8px is not.

const CHECKS: { key: string; what: string; fix: string; test: (prop: string, value: string) => boolean }[] = [
  {
    key: 'raw-colour',
    what: 'raw colours',
    fix: 'Use a colour token from app/tokens.css (var(--ink), var(--muted), var(--surface)…), or a color-mix() of tokens. See docs/design-system/tokens.md.',
    test: (prop, value) =>
      /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i.test(value) ||
      (/^(color|background(-color)?|border(-[a-z]+)*|outline(-color)?|fill|stroke|caret-color|accent-color|text-decoration(-color)?|(box|text)-shadow)$/.test(
        prop,
      ) &&
        /\b(white|black|red|green|blue|yellow|orange|pink|purple|gr[ae]y)\b/i.test(value)),
  },
  {
    key: 'raw-font-size',
    what: 'raw font-size values',
    fix: 'Use a type token: var(--text-xs), var(--text-md), var(--text-speech), var(--text-lg), var(--text-xl) or var(--text-display).',
    test: (prop, value) => prop === 'font-size' && /\d|small|medium|large/.test(value),
  },
  {
    key: 'raw-font-weight',
    what: 'raw font-weight values',
    fix: 'Use var(--weight-regular), var(--weight-medium) or var(--weight-semibold).',
    test: (prop, value) => prop === 'font-weight' && /\d|bold|normal|light/.test(value),
  },
  {
    key: 'raw-radius',
    what: 'raw border-radius values',
    fix: 'Use var(--radius-xs), var(--radius-sm), var(--radius-md), var(--radius-lg) or var(--radius-full).',
    test: (prop, value) => /^border(-[a-z]+)*-radius$/.test(prop) && hasLength(value),
  },
  {
    key: 'raw-spacing',
    what: 'raw spacing values (margin, padding, gap)',
    fix: 'Use var(--space-1) to var(--space-7); a negative space is calc(var(--space-N) * -1).',
    test: (prop, value) => /^(margin|padding)(-[a-z]+)*$|^(row-|column-)?gap$/.test(prop) && hasLength(value),
  },
  {
    key: 'raw-duration',
    what: 'raw durations',
    fix: 'Use var(--duration-fast) or var(--duration-base). See docs/design-system/motion.md.',
    test: (prop, value) => /^(transition|animation)(-[a-z]+)*$/.test(prop) && /(^|[\s,(])(0*[1-9]\d*|\d*\.\d*[1-9]\d*)m?s\b/.test(value),
  },
  {
    key: 'raw-shadow',
    what: 'raw shadows',
    fix: 'Use var(--shadow) or var(--shadow-overlay). A 1px ring in --border is a border, not a shadow: see docs/design-system/tokens.md.',
    test: (prop, value) => (prop === 'box-shadow' || prop === 'text-shadow' || (prop === 'filter' && value.includes('drop-shadow('))) && hasLength(value),
  },
]

/** A non-zero length: 12px, 1.5px, 0.5em, 50%. */
function hasLength(value: string) {
  return /(^|[\s,(+*/-])(0*[1-9]\d*(\.\d+)?|\d*\.\d*[1-9]\d*)(px|r?em|%|vw|vh|ch|pt)\b/.test(value)
}

/** The value with every var(--token) taken out; a fallback after the comma stays, since it is a raw value too. */
function withoutTokens(value: string) {
  let out = value
  for (let last = ''; last !== out; ) {
    last = out
    out = out.replace(/var\(--[\w-]+\s*\)/g, 'T').replace(/var\(--[\w-]+\s*,/g, '(')
  }
  return out
}

function scan(file: string, css: string): Map<string, Finding[]> {
  const found = new Map(CHECKS.map((c) => [c.key, [] as Finding[]]))
  for (const rule of rules(css)) {
    for (const d of rule.declarations) {
      const value = withoutTokens(d.value)
      for (const check of CHECKS) {
        if (check.test(d.prop, value)) found.get(check.key)?.push({ file, line: d.line, text: `${d.prop}: ${d.value}` })
      }
    }
  }
  return found
}

describe('raw values outside app/tokens.css', () => {
  it('self-check: a planted raw value of each kind is caught, and token uses are not', () => {
    const planted = scan(
      'fixture.css',
      `.a { color: #fff; font-size: 13px; font-weight: 600; border-radius: 8px; padding: 0 12px; transition: scale 150ms; box-shadow: 0 0 0 1px var(--border); }
       .b { color: var(--ink); font-size: var(--text-xs); font-weight: var(--weight-medium); border-radius: var(--radius-sm);
            margin: calc(var(--space-2) * -1) 0; gap: 0; transition: scale var(--duration-fast) var(--ease-out); box-shadow: var(--shadow); }`,
    )
    for (const check of CHECKS) expect(planted.get(check.key)?.map((f) => f.line)).toEqual([1])
  })

  const files = sources((p) => p.endsWith('.css') && p !== 'app/tokens.css')
  const all = files.map((file) => scan(file, read(file)))
  it.each(CHECKS)('$key stays within each folder’s bound', ({ key, what, fix }) => {
    expect(
      ratchet(
        key,
        what,
        all.flatMap((m) => m.get(key) ?? []),
        fix,
      ).join('\n\n'),
    ).toBe('')
  })
})
