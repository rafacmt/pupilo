import { describe, expect, it } from 'vitest'
import { type Finding, lineAt, ratchet, read, sources } from './css'

// Test 3. A control written as a raw element in a .tsx outside components/ui/, counted per folder. The primitives
// in components/ui/ are where these elements belong; everywhere else uses them.

const ELEMENTS = [
  { key: 'raw-button', what: 'raw <button>', pattern: /<button\b/g, fix: 'Use Button or IconButton from components/ui/.' },
  { key: 'raw-input', what: 'raw <input>', pattern: /<input\b/g, fix: 'Use the field primitive from components/ui/.' },
  { key: 'raw-textarea', what: 'raw <textarea>', pattern: /<textarea\b/g, fix: 'Use the field primitive from components/ui/.' },
  { key: 'raw-dialog', what: 'raw <dialog>', pattern: /<dialog\b/g, fix: 'Use the Dialog primitive from components/ui/.' },
  { key: 'role-dialog', what: 'role="dialog"', pattern: /role=\{?\s*["'`]dialog["'`]/g, fix: 'Use the Dialog primitive from components/ui/.' },
]
const SEE = 'See docs/design-system/components.md.'

function scan(file: string, tsx: string): Map<string, Finding[]> {
  return new Map(
    ELEMENTS.map(({ key, pattern }) => [
      key,
      [...tsx.matchAll(pattern)].map((m) => {
        const line = lineAt(tsx, m.index)
        return { file, line, text: tsx.split('\n')[line - 1].trim() }
      }),
    ]),
  )
}

describe('raw elements outside components/ui/', () => {
  it('self-check: each planted element is caught', () => {
    const planted = scan('fixture.tsx', '<div>\n<button type="button" /><input /><textarea /><dialog /><div role="dialog" />\n</div>')
    for (const { key } of ELEMENTS) expect(planted.get(key)?.map((f) => f.line)).toEqual([2])
  })

  const files = sources((p) => p.endsWith('.tsx') && !p.startsWith('components/ui/'))
  const all = files.map((file) => scan(file, read(file)))
  it.each(ELEMENTS)('$key stays within each folder’s bound', ({ key, what, fix }) => {
    expect(
      ratchet(
        key,
        what,
        all.flatMap((m) => m.get(key) ?? []),
        `${fix} ${SEE}`,
      ).join('\n\n'),
    ).toBe('')
  })
})
