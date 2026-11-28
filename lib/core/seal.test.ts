import { randomBytes } from 'node:crypto'
import { expect, it } from 'vitest'
import { seal, unseal } from './seal'

const secret = randomBytes(32).toString('hex')
const key = { topic: 'Lua', questions: [{ id: 1, criterion: 'segredo' }] }

it('opens what it sealed', () => expect(unseal(seal(key, secret), secret)).toEqual(key))
it('does not show the content', () => expect(Buffer.from(seal(key, secret), 'base64url').toString('utf8')).not.toContain('segredo'))
it('refuses a changed seal', () => {
  const sealed = Buffer.from(seal(key, secret), 'base64url')
  sealed[sealed.length - 1] ^= 1
  expect(() => unseal(sealed.toString('base64url'), secret)).toThrow()
})
it('refuses another secret', () => expect(() => unseal(seal(key, secret), randomBytes(32).toString('hex'))).toThrow())
