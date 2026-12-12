import { describe, expect, it } from 'vitest'
import { type Finding, folderOf, ratchet, read, rules, sources } from './css'

// Test 4. The same rule body in three or more CSS modules: a class that should be one global class or a primitive
// (AGENTS.md: extract on the third occurrence). A body is its declarations, whitespace collapsed and sorted, so the
// order they are written in does not matter. Bodies of one or two declarations are left out: `display: grid;
// gap: var(--space-2)` in seven modules is layout, not a copied rule (measured: with two, 94 findings, mostly that;
// from three, the visually-hidden block, the icon svg, the field and the headings). Rules inside @keyframes are left
// out too.
//
// Removing one copy can drop a group under three modules, which lowers the count of every other folder in the
// group; the failure message then names each of those folders, and each bound is lowered in the same commit.

const body = (declarations: { prop: string; value: string }[]) =>
  declarations
    .map((d) => `${d.prop}: ${d.value.replace(/\s+/g, ' ')}`)
    .sort()
    .join('; ')

function repeated(modules: { file: string; css: string }[]): Finding[] {
  const copies = new Map<string, Finding[]>()
  for (const { file, css } of modules) {
    for (const rule of rules(css)) {
      if (rule.declarations.length < 3 || rule.atRules.some((a) => a.startsWith('@keyframes'))) continue
      const key = body(rule.declarations)
      copies.set(key, [...(copies.get(key) ?? []), { file, line: rule.line, text: rule.selector }])
    }
  }
  return [...copies.values()].flatMap((group) => {
    const files = new Set(group.map((f) => f.file))
    if (files.size < 3) return []
    const where = [...new Set(group.map((f) => folderOf(f.file)))].join(', ')
    return group.map((f) => ({ ...f, text: `${f.text} — same body in ${files.size} modules (folders: ${where})` }))
  })
}

describe('rules repeated across CSS modules', () => {
  it('self-check: a body copied into three modules is caught, in any order, and two copies are not', () => {
    const rule = '.hidden {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n}'
    const reordered = '.gone { height: 1px; width: 1px; position: absolute }'
    expect(
      repeated([
        { file: 'a/x.module.css', css: rule },
        { file: 'b/y.module.css', css: reordered },
        { file: 'c/z.module.css', css: rule },
      ]),
    ).toHaveLength(3)
    expect(
      repeated([
        { file: 'a/x.module.css', css: rule },
        { file: 'b/y.module.css', css: rule },
      ]),
    ).toHaveLength(0)
  })

  it('repeated-rule stays within each folder’s bound', () => {
    const modules = sources((p) => p.endsWith('.module.css')).map((file) => ({ file, css: read(file) }))
    const fix =
      'Move the rule to one shared place (a global class in app/globals.css or a primitive in components/ui/) and delete the copies; ' +
      'then lower the bound of every folder the message lists. See docs/design-system/README.md.'
    expect(ratchet('repeated-rule', 'rules whose body is copied in 3+ CSS modules', repeated(modules), fix).join('\n\n')).toBe('')
  })
})
