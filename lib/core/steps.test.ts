import { expect, it } from 'vitest'
import { report, type Step, withSteps } from './steps'

it('hands reported steps to the listener of the current run only', async () => {
  const seen: Step[] = []
  await withSteps(
    (s) => seen.push(s),
    async () => {
      await Promise.resolve()
      report({ kind: 'checked' })
    },
  )
  report({ kind: 'wrote', asking: true })
  expect(seen).toEqual([{ kind: 'checked' }])
})
