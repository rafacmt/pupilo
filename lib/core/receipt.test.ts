import { describe, expect, it } from 'vitest'
import { receipt } from './receipt'

const KEY = '00'.repeat(32)
const PUPIL = '11111111-1111-1111-1111-111111111111'

describe('receipt', () => {
  it('matches the HMAC record_exam computes in Postgres', () => {
    // The value Postgres gives for the same message and key with pgcrypto's hmac().
    expect(receipt(KEY, PUPIL, 1, 3, true, false)).toBe('a12d7e1b1393b698c498d7a60ac895ff57a6191f4a0bdd76ee7fbba7587eba18')
  })
  it('changes with the outcome', () => {
    expect(receipt(KEY, PUPIL, 1, 3, true, false)).not.toBe(receipt(KEY, PUPIL, 1, 3, false, false))
    expect(receipt(KEY, PUPIL, 1, 3, false, true)).not.toBe(receipt(KEY, PUPIL, 1, 3, false, false))
  })
})
