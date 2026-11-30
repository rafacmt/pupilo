import { expect, it } from 'vitest'
import { flatStill } from './stills'

it('draws the flat notebook in the cover colour', () => {
  const image = flatStill('#f5a623')
  expect(image.startsWith('data:image/svg+xml,')).toBe(true)
  expect(decodeURIComponent(image)).toContain('fill="#f5a623"')
})
