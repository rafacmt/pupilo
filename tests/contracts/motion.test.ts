import { describe, expect, it } from 'vitest'
import { type Finding, ratchet, read, rules, sources } from './css'

// Test 6. Every stylesheet that animates handles reduced motion itself (WCAG 2.3.3).
//
// How the global rule counts: app/globals.css ends with `:root[data-motion="reduce"] * { animation: none !important;
// transition: none !important }`. That covers "Reduzir" on the preferences page, for every file. It does not cover a
// system set to reduce motion: lib/preferences.ts sets data-motion only from the stored choice, never from
// prefers-reduced-motion. So the global rule excuses no file. A file passes when it has its own
// prefers-reduced-motion query, either `reduce` (turning the motion off) or `no-preference` (turning it on only
// for those who did not ask). The second test checks that the global rule is still there.

const MOVES = /^(animation|transition)(-name|-property)?$/

function scan(file: string, css: string): Finding[] {
  if (css.includes('prefers-reduced-motion')) return []
  const first = rules(css)
    .flatMap((r) => r.declarations)
    .find((d) => MOVES.test(d.prop) && !/^(none|initial|unset)$/.test(d.value))
  return first ? [{ file, line: first.line, text: `${first.prop}: ${first.value}` }] : []
}

describe('reduced motion', () => {
  it('self-check: a file that animates with no reduced-motion query is caught, one with the query is not', () => {
    expect(scan('a.css', '.a {\n  transition: scale var(--duration-fast);\n}')).toEqual([
      { file: 'a.css', line: 2, text: 'transition: scale var(--duration-fast)' },
    ])
    expect(scan('b.css', '.a { animation: x 1s }\n@media (prefers-reduced-motion: reduce) { .a { animation: none } }')).toEqual([])
  })

  it('the global "Reduzir" rule in app/globals.css still stops every animation and transition', () => {
    const global = rules(read('app/globals.css')).find((r) => r.selector.startsWith(':root[data-motion="reduce"] *'))
    expect(global?.declarations.map((d) => `${d.prop}: ${d.value}`)).toEqual(['animation: none !important', 'transition: none !important'])
  })

  it('reduced-motion stays within each folder’s bound', () => {
    const findings = sources((p) => p.endsWith('.css') && p !== 'app/tokens.css').flatMap((file) => scan(file, read(file)))
    const fix =
      'Add an @media (prefers-reduced-motion: reduce) block that sets animation or transition to none for the rules that move, ' +
      'or wrap the motion in @media (prefers-reduced-motion: no-preference). See docs/design-system/motion.md (WCAG 2.3.3).'
    expect(ratchet('reduced-motion', 'stylesheets that animate with no prefers-reduced-motion query', findings, fix).join('\n\n')).toBe('')
  })
})
