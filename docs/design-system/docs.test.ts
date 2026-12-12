import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..', '..')
const MAX = 16_000
const ROOTS = ['app', 'components', 'lib', 'scripts', 'docs', 'prototypes', 'data', 'public', 'experiments', 'e2e', 'mobile']
const EXTENSIONS = ['', '.ts', '.tsx', '.css', '.module.css', '.mjs', '.md']

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

const docs = [join(root, 'docs', 'design-system.md'), ...walk(here)]
  .filter((path) => path.endsWith('.md'))
  .map((path) => ({ path, name: relative(root, path), lines: readFileSync(path, 'utf8').split('\n') }))

function slug(heading: string) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

function anchors(path: string) {
  return new Set(
    readFileSync(path, 'utf8')
      .split('\n')
      .filter((line) => /^#{1,6} /.test(line))
      .map((line) => slug(line.replace(/^#+ /, ''))),
  )
}

function defined(...files: string[]) {
  const names = new Set<string>()
  for (const file of files) for (const match of readFileSync(join(root, file), 'utf8').matchAll(/(--[a-z][a-z0-9-]*)\s*:/g)) names.add(match[1])
  return names
}

const tokens = defined('app/tokens.css', 'app/globals.css')
// history.md compares the application with the flow prototype, so it may cite the prototype's own tokens.
const prototypeTokens = defined('prototypes/pupil-flow/flow.html')
const ui = join(root, 'components', 'ui')

describe('design-system docs', () => {
  it('keeps every file under 16,000 characters', () => {
    const errors = docs
      .map(({ path, name }) => ({ name, size: Buffer.byteLength(readFileSync(path, 'utf8')) }))
      .filter(({ size }) => size > MAX)
      .map(({ name, size }) => `${name}: ${size} bytes, over ${MAX}. Fix: move a section into its own file and link it from README.md.`)
    expect(errors).toEqual([])
  })

  it('cites only paths and anchors that exist', () => {
    const errors: string[] = []
    let seen = 0
    for (const { path, name, lines } of docs) {
      lines.forEach((line, i) => {
        const at = `${name}:${i + 1}`
        for (const [, target] of line.matchAll(/\]\(([^)\s]+)\)/g)) {
          if (/^[a-z]+:/.test(target)) continue
          seen++
          const [file, anchor] = target.split('#')
          const resolved = file ? join(dirname(path), file) : path
          if (!existsSync(resolved)) {
            errors.push(`${at}: link "${target}" points to a missing file. Fix: correct the relative path from ${name}.`)
          } else if (anchor && resolved.endsWith('.md') && !anchors(resolved).has(anchor)) {
            errors.push(`${at}: link "${target}" names a heading that does not exist. Fix: use the heading's anchor in ${relative(root, resolved)}.`)
          }
        }
        for (const [, cited] of line.matchAll(/`([^`\s]+)`/g)) {
          const path = cited.replace(/\/$/, '')
          if (!ROOTS.includes(path.split('/')[0]) || !path.includes('/') || path.includes('<')) continue
          if (path.startsWith('components/ui') && !existsSync(ui)) continue
          seen++
          if (!EXTENSIONS.some((extension) => existsSync(join(root, path + extension)))) {
            errors.push(`${at}: path \`${cited}\` does not exist. Fix: correct it, or drop the citation if the file is gone.`)
          }
        }
      })
    }
    expect(seen).toBeGreaterThan(50)
    expect(errors).toEqual([])
  })

  it('cites only tokens that exist', () => {
    const errors: string[] = []
    let seen = 0
    for (const { name, lines } of docs) {
      const known = name.endsWith('history.md') ? new Set([...tokens, ...prototypeTokens]) : tokens
      lines.forEach((line, i) => {
        for (const [, token, wildcard] of line.matchAll(/(?<![\w-])(--[a-z][a-z0-9-]*)(\*)?/g)) {
          seen++
          const found = wildcard ? [...known].some((name) => name.startsWith(token)) : known.has(token)
          if (!found) errors.push(`${name}:${i + 1}: token \`${token}${wildcard ?? ''}\` is not defined in app/tokens.css or app/globals.css. Fix: use the token's current name.`)
        }
      })
    }
    expect(seen).toBeGreaterThan(50)
    expect(errors).toEqual([])
  })

  it('indexes every file of components/ui/ in components.md', () => {
    if (!existsSync(ui)) return
    const index = readFileSync(join(here, 'components.md'), 'utf8')
    const errors = readdirSync(ui)
      .filter((file) => !/\.(module\.css|stories\.tsx?|test\.tsx?|spec\.tsx?)$/.test(file))
      .filter((file) => !index.includes(`components/ui/${file}`))
      .map((file) => `docs/design-system/components.md: components/ui/${file} is missing. Fix: add one line to the index with its name, \`components/ui/${file}\` and what it is for.`)
    expect(errors).toEqual([])
  })
})
