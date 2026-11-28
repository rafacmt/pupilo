import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

const key = (secret: string) => Buffer.from(secret, 'hex')

/** Seals a value with AES-256-GCM, so the browser can carry it but neither read nor change it. `secret` is 32 bytes in hex. */
export function seal(value: unknown, secret: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(secret), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

/** Opens a sealed value. Throws when the seal was changed or made with another secret. */
export function unseal<T>(sealed: string, secret: string): T {
  const data = Buffer.from(sealed, 'base64url')
  const decipher = createDecipheriv('aes-256-gcm', key(secret), data.subarray(0, 12), { authTagLength: 16 })
  decipher.setAuthTag(data.subarray(12, 28))
  return JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8'))
}
