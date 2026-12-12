import { expect, it } from 'vitest'
import { STICKERS } from '../../../lib/badges'
import { TWEMOJI } from './twemoji'

it('has local vector shapes for every wearable sticker', () => {
  for (const emoji of STICKERS) {
    expect(TWEMOJI[emoji]).toMatch(/<path/)
    expect(TWEMOJI[emoji]).not.toMatch(/<script|href=|onload=/i)
  }
})
