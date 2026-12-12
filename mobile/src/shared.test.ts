import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const app = join(root, 'mobile/src')
/** Packages no file the app bundles may import: the web's framework, the 3D library and the server's model calls. */
const WEB_ONLY = /^(next|next\/.*|three|react-dom|ai|@ai-sdk\/.*|node:.*)$/
/** Shared files that hold the browser's own state (localStorage, document, relative fetch). The app has its own. */
const BROWSER_STATE = ['lib/storage.ts', 'lib/i18n.ts', 'lib/api.ts', 'lib/core/model.ts', 'lib/core/steps.ts']

/** The specifiers a file imports at run time: `import type` and `export type` are erased and left out. */
function runtimeImports(file: string): string[] {
  const source = readFileSync(file, 'utf8')
  return [...source.matchAll(/^(?:import|export)\s+(?!type\s)[^;'"]*?from\s+'([^']+)'/gm), ...source.matchAll(/^import\s+'([^']+)'/gm)].map((m) => m[1])
}

function resolveFile(from: string, spec: string): string | null {
  const base = spec.startsWith('@pupilo/')
    ? join(root, spec.slice(8))
    : spec.startsWith('@/')
      ? join(app, spec.slice(2))
      : spec.startsWith('.')
        ? resolve(dirname(from), spec)
        : null
  if (!base) return null
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    try {
      if (readFileSync(candidate)) return candidate
    } catch {}
  }
  throw new Error(`Cannot resolve ${spec} from ${from}`)
}

const b = (file: string) => file.replace(`${root}/`, '')

const appFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? appFiles(join(dir, e.name)) : /\.tsx?$/.test(e.name) && !/\.(test|d)\.ts$/.test(e.name) ? [join(dir, e.name)] : [],
  )

describe('the shared code the app bundles', () => {
  it('reaches no web-only package', () => {
    const seen = new Set<string>()
    const offending: string[] = []
    const visit = (file: string) => {
      if (seen.has(file)) return
      seen.add(file)
      for (const spec of runtimeImports(file)) {
        if (WEB_ONLY.test(spec)) offending.push(`${file.replace(root, '')} imports ${spec}`)
        const next = resolveFile(file, spec)
        if (next && BROWSER_STATE.some((b) => next === join(root, b))) offending.push(`${file.replace(root, '')} reaches ${b(next)}`)
        if (next) visit(next)
      }
    }
    for (const file of appFiles(app)) visit(file)
    expect(offending).toEqual([])
  })
})
