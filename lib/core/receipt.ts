import { createHmac } from 'node:crypto'

/**
 * Proof that the exam route graded one question for a Pupilo Escola pupil: an HMAC-SHA256, in hex, of
 * `pupil|round|question|accepted|abstained` with a key the database also holds. `record_exam` refuses a result
 * whose receipt does not match, so a student's browser can report a grade but cannot make one up.
 */
export function receipt(secret: string, pupil: string, round: number, question: number, accepted: boolean, abstained: boolean): string {
  return createHmac('sha256', Buffer.from(secret, 'hex'))
    .update(`${pupil}|${round}|${question}|${accepted ? 1 : 0}|${abstained ? 1 : 0}`)
    .digest('hex')
}
