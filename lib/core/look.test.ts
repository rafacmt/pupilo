import { expect, it } from 'vitest'
import { region } from './look'

it('gives no part for null or a broken box', () => {
  expect(region(null)).toBeNull()
  expect(region({ x: 0.1, y: 0.1, largura: 0, altura: 0.2 })).toBeNull()
  expect(region({ x: Number.NaN, y: 0.1, largura: 0.2, altura: 0.2 })).toBeNull()
})

it('pads a part and keeps it inside the drawing', () => {
  const b = region({ x: 0.4, y: 0.4, largura: 0.2, altura: 0.2 })
  expect(b?.x).toBeCloseTo(0.32)
  expect(b?.w).toBeCloseTo(0.36)
  const corner = region({ x: 0.9, y: -0.1, largura: 0.3, altura: 0.3 })
  expect(corner?.x).toBeCloseTo(1 - (corner?.w ?? 0))
  expect(corner?.y).toBe(0)
})

it('keeps a tiny part large enough to see', () => {
  expect(region({ x: 0.5, y: 0.5, largura: 0.01, altura: 0.01 })?.w).toBeCloseTo(0.2)
})
