import { describe, expect, it } from 'vitest'
import { examHash, receipt } from './receipt'

const KEY = '00'.repeat(32)
const PUPIL = '11111111-1111-1111-1111-111111111111'
const EXAM = examHash('SEALED')
const ASKED = 'O que é a fotossíntese?'

describe('receipt', () => {
  it('matches the hashes and the HMAC record_exam computes in Postgres', () => {
    // The values Postgres gives for the same inputs with sha256() and pgcrypto's hmac().
    expect(EXAM).toBe('d8e283d959d759036209e868ca4b18fb0306bbe9f04c135267e01131ada566cc')
    expect(receipt(KEY, PUPIL, 1, 3, true, false, EXAM, ASKED)).toBe('d74c45ac7b6ac6bb9b2dae4259607564d4f518c210a928b0cc63a867cca74cab')
  })
  it('changes with the outcome', () => {
    expect(receipt(KEY, PUPIL, 1, 3, true, false, EXAM, ASKED)).not.toBe(receipt(KEY, PUPIL, 1, 3, false, false, EXAM, ASKED))
    expect(receipt(KEY, PUPIL, 1, 3, false, true, EXAM, ASKED)).not.toBe(receipt(KEY, PUPIL, 1, 3, false, false, EXAM, ASKED))
  })
  it('changes with the exam and the question text', () => {
    expect(receipt(KEY, PUPIL, 1, 3, true, false, examHash('OTHER'), ASKED)).not.toBe(receipt(KEY, PUPIL, 1, 3, true, false, EXAM, ASKED))
    expect(receipt(KEY, PUPIL, 1, 3, true, false, EXAM, 'Outra pergunta?')).not.toBe(receipt(KEY, PUPIL, 1, 3, true, false, EXAM, ASKED))
  })
})
