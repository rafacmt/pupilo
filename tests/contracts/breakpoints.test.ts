import { describe, expect, it } from 'vitest'
import { blank, type Finding, lineAt, read, sources } from './css'

// Test 8. Width breakpoints come from a fixed set: the eleven in use on 2026-12-12, in @media in the stylesheets and
// in matchMedia() in the components. A new value fails at once, with no per-folder allowance. To add one, add it here
// in the same commit with the reason, and to docs/design-system/tokens.md. @container queries are left out: they
// measure a component's own box, not the window.
const BREAKPOINTS = [480, 520, 560, 599, 700, 720, 760, 899, 900, 1279, 1280]

const QUERY = /@media[^{]*|matchMedia\(\s*(['"`])(.*?)\1/g
const WIDTH = /\((?:min|max)-width:\s*(\d+(?:\.\d+)?)(px|r?em)?\s*\)/g

function scan(file: string, text: string): Finding[] {
  return [...text.matchAll(QUERY)].flatMap((q) =>
    [...q[0].matchAll(WIDTH)]
      .filter((m) => m[2] !== 'px' || !BREAKPOINTS.includes(Number(m[1])))
      .map((m) => ({ file, line: lineAt(text, q.index + m.index), text: m[0] })),
  )
}

describe('breakpoints', () => {
  it('self-check: a width outside the set is caught, one inside is not', () => {
    const css = '@media (max-width: 899px) {}\n@media (min-width: 1024px) {}\n@media print, (max-width: 40em) {}\n@container (max-width: 380px) {}'
    expect(scan('fixture.css', css).map((f) => f.line)).toEqual([2, 3])
    expect(scan('fixture.tsx', "if (matchMedia('(max-width: 1000px)').matches) return").map((f) => f.text)).toEqual(['(max-width: 1000px)'])
  })

  it('every min-width and max-width is one of the set', () => {
    const findings = sources((p) => /\.(css|tsx?)$/.test(p)).flatMap((file) => scan(file, file.endsWith('.css') ? blank(read(file)) : read(file)))
    const message = findings.map(
      (f) => `${f.file}:${f.line} uses ${f.text}, which is not a breakpoint. Use one of ${BREAKPOINTS.join(', ')} px (tests/contracts/breakpoints.test.ts).`,
    )
    expect(message.join('\n')).toBe('')
  })
})
