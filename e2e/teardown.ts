import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { AXE_RESULTS, EXCEPTIONS } from './fixtures'

type Result = { screen: string; project: string; rules: string[] }

/**
 * After a run with `--update-snapshots`, writes what axe found into the exceptions file: one entry per screen and rule,
 * with the projects it was found in. Only the screens and projects that ran are replaced.
 */
export default function teardown() {
  if (!existsSync(AXE_RESULTS)) return
  const listed: Record<string, Record<string, string[]>> = existsSync(EXCEPTIONS) ? JSON.parse(readFileSync(EXCEPTIONS, 'utf8')) : {}
  for (const file of readdirSync(AXE_RESULTS)) {
    const { screen, project, rules }: Result = JSON.parse(readFileSync(join(AXE_RESULTS, file), 'utf8'))
    const entry = listed[screen] ?? {}
    for (const rule of Object.keys(entry)) entry[rule] = entry[rule].filter((p) => p !== project)
    for (const rule of rules) entry[rule] = [...(entry[rule] ?? []), project]
    listed[screen] = Object.fromEntries(
      Object.entries(entry)
        .filter(([, projects]) => projects.length)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([rule, projects]) => [rule, projects.sort()]),
    )
  }
  const sorted = Object.fromEntries(Object.entries(listed).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(EXCEPTIONS, `${JSON.stringify(sorted, null, 2)}\n`)
  rmSync(AXE_RESULTS, { recursive: true })
}
