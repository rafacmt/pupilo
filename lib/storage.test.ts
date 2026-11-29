import { expect, it, vi } from 'vitest'
import { eraseAll } from './storage'

it("erases every key Pupilo wrote and leaves other sites' keys alone", () => {
  const store: Record<string, string> = { 'pupilo.pupils': '[]', 'pupilo.preferences': '{}', 'pupilo.muted': '1', other: 'x' }
  Object.defineProperty(store, 'removeItem', { value: (key: string) => delete store[key], enumerable: false })
  vi.stubGlobal('localStorage', store)
  vi.stubGlobal('document', { documentElement: { dataset: { motion: 'reduce', text: 'larger' } } })
  eraseAll()
  expect(Object.keys(store)).toEqual(['other'])
  expect(document.documentElement.dataset).toEqual({})
  vi.unstubAllGlobals()
})
