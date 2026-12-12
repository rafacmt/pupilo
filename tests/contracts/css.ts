import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The repository root, so every path in a message is relative to it. */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')

const EXCEPTIONS = join(ROOT, 'tests/contracts/exceptions')

/** Every file under app/ and components/ whose path passes `keep`, as repository-relative POSIX paths. */
export function sources(keep: (path: string) => boolean): string[] {
  return ['app', 'components'].flatMap((dir) =>
    readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' })
      .map((name) =>
        relative(ROOT, join(ROOT, dir, name))
          .split('\\')
          .join('/'),
      )
      .filter(keep)
      .sort(),
  )
}

export const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

/** The folder a finding is counted in: the file's own directory. */
export const folderOf = (path: string) => path.slice(0, path.lastIndexOf('/'))

/** 1-based line of a character offset. */
export const lineAt = (text: string, index: number) => text.slice(0, index).split('\n').length

export type Declaration = { prop: string; value: string; line: number }
export type Rule = { selector: string; line: number; atRules: string[]; declarations: Declaration[] }

/** Comments and the inside of url(...) turned into spaces, newlines kept, so offsets and lines stay true. */
export function blank(css: string): string {
  const spaces = (s: string) => s.replace(/[^\n]/g, ' ')
  return css.replace(/\/\*[\s\S]*?\*\//g, spaces).replace(/url\(([^)]*)\)/g, (_, inner: string) => `url(${spaces(inner)})`)
}

/** The style rules of a stylesheet, flat, each with the at-rules around it. Enough for the files here: no nesting. */
export function rules(css: string): Rule[] {
  const text = blank(css)
  const out: Rule[] = []
  const stack: ({ kind: 'at'; prelude: string } | ({ kind: 'rule' } & Rule))[] = []
  let start = 0
  const declare = (end: number) => {
    const top = stack.at(-1)
    const chunk = text.slice(start, end)
    const colon = chunk.indexOf(':')
    if (top?.kind !== 'rule' || colon < 0) return
    const at = start + chunk.search(/\S/)
    top.declarations.push({ prop: chunk.slice(0, colon).trim().toLowerCase(), value: chunk.slice(colon + 1).trim(), line: lineAt(text, at) })
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '{') {
      const prelude = text.slice(start, i).trim()
      const line = lineAt(text, start + text.slice(start, i).search(/\S/))
      const atRules = stack.flatMap((s) => (s.kind === 'at' ? [s.prelude] : []))
      stack.push(prelude.startsWith('@') ? { kind: 'at', prelude } : { kind: 'rule', selector: prelude.replace(/\s+/g, ' '), line, atRules, declarations: [] })
      start = i + 1
    } else if (c === ';') {
      declare(i)
      start = i + 1
    } else if (c === '}') {
      declare(i)
      const top = stack.pop()
      if (top?.kind === 'rule') out.push({ selector: top.selector, line: top.line, atRules: top.atRules, declarations: top.declarations })
      start = i + 1
    }
  }
  return out
}

export type Finding = { file: string; line: number; text: string }

/** Every key an exceptions file may hold; exceptions.test.ts refuses any other, so a typo cannot hide a count. */
export const KEYS = [
  'raw-colour',
  'raw-font-size',
  'raw-font-weight',
  'raw-radius',
  'raw-spacing',
  'raw-duration',
  'raw-shadow',
  'raw-button',
  'raw-input',
  'raw-textarea',
  'raw-dialog',
  'role-dialog',
  'repeated-rule',
  'disabled-meaning',
  'reduced-motion',
  'focus-outline',
]

/** Bounds per folder, from tests/contracts/exceptions/<folder with / as .>.json. A missing file or key means 0. */
export function bounds(): Map<string, Record<string, number>> {
  return new Map(
    readdirSync(EXCEPTIONS)
      .filter((name) => name.endsWith('.json'))
      .map((name) => [name.slice(0, -5).replaceAll('.', '/'), JSON.parse(readFileSync(join(EXCEPTIONS, name), 'utf8'))]),
  )
}

export const exceptionFile = (folder: string) => `tests/contracts/exceptions/${folder.replaceAll('/', '.')}.json`

/**
 * The ratchet. Counts `findings` per folder and compares each count with the folder's bound for `key`.
 * Above the bound fails with every finding and `fix`; below it fails too, asking for the bound to be lowered,
 * so a bound only ever goes down. Returns the failure messages, empty when every folder matches.
 */
export function ratchet(key: string, what: string, findings: Finding[], fix: string): string[] {
  const byFolder = Map.groupBy(findings, (f) => folderOf(f.file))
  const limits = bounds()
  const folders = new Set([...byFolder.keys(), ...[...limits].filter(([, b]) => key in b).map(([folder]) => folder)])
  const messages: string[] = []
  for (const folder of [...folders].sort()) {
    const found = byFolder.get(folder) ?? []
    const limit = limits.get(folder)?.[key] ?? 0
    const file = exceptionFile(folder)
    if (found.length > limit) {
      messages.push(
        `${folder} has ${found.length} ${what}; the limit is ${limit} ("${key}" in ${file}). ${fix}\n` +
          found.map((f) => `  ${f.file}:${f.line}  ${f.text}`).join('\n'),
      )
    } else if (found.length < limit) {
      messages.push(
        `${folder} now has ${found.length} ${what}, below its limit of ${limit}. Good: lower "${key}" in ${file} to ${found.length} ` +
          '(delete the key at 0, and the file when it is empty) so the count cannot grow back.',
      )
    }
  }
  return messages
}
