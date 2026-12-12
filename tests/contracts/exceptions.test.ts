import { describe, expect, it } from 'vitest'
import { bounds, exceptionFile, KEYS } from './css'

// The exceptions files themselves: one per folder, so two changes in different folders never touch the same file.
// Each holds positive whole-number bounds under known keys; anything else would let a count hide.

describe('contract exceptions', () => {
  it('every exceptions file holds only known keys with positive whole-number bounds', () => {
    const wrong = [...bounds()].flatMap(([folder, limits]) =>
      Object.entries(limits)
        .filter(([key, n]) => !KEYS.includes(key) || !Number.isInteger(n) || n < 1)
        .map(
          ([key, n]) =>
            `${exceptionFile(folder)}: "${key}": ${n} is not allowed. Keys are ${KEYS.join(', ')}; a bound is a whole number from 1 (delete it at 0).`,
        ),
    )
    expect(wrong.join('\n')).toBe('')
  })
})
