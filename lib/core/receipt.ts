import { createHash, createHmac } from 'node:crypto'

/** The SHA-256, in hex, of a sealed exam: the `exam` a receipt is bound to. */
export const examHash = (sealed: string) => createHash('sha256').update(sealed, 'utf8').digest('hex')

/**
 * Proof that the exam route graded one question for a Pupilo Escola pupil: an HMAC-SHA256, in hex, of
 * `pupil|round|question|accepted|abstained|exam|text`, where `exam` is `examHash` of the sealed exam and `text` the
 * SHA-256 of the question's text, with a key the database also holds. `record_exam` refuses a result whose receipt
 * does not match, so a student's browser can report a grade but cannot make one up, swap the exam or reword the question.
 */
export function receipt(
  secret: string,
  pupil: string,
  round: number,
  question: number,
  accepted: boolean,
  abstained: boolean,
  exam: string,
  text: string,
): string {
  const asked = createHash('sha256').update(text, 'utf8').digest('hex')
  return createHmac('sha256', Buffer.from(secret, 'hex'))
    .update(`${pupil}|${round}|${question}|${accepted ? 1 : 0}|${abstained ? 1 : 0}|${exam}|${asked}`)
    .digest('hex')
}
