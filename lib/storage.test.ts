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

it('places the example pupils once per browser, in the chosen language, after the pupils it keeps', async () => {
  vi.doMock('react', () => ({ useCallback: (f: unknown) => f, useSyncExternalStore: (_: unknown, read: () => unknown) => read() }))
  for (const [kept, first] of [
    [{ 'pupilo.preferences': '{"locale":"pt"}' }, 'Clorofila'],
    [{ 'pupilo.preferences': '{"locale":"en"}' }, 'Chlorophyll'],
    [{ 'pupilo.pupils': '[{"id":"mine","name":"Stuart"}]' }, 'Stuart'],
    [{ 'pupilo.pupils': '[]', 'pupilo.examples': '1' }, undefined],
  ] as const) {
    const store: Record<string, string> = { ...kept }
    Object.defineProperty(store, 'getItem', { value: (key: string) => store[key] ?? null, enumerable: false })
    Object.defineProperty(store, 'setItem', { value: (key: string, value: string) => (store[key] = value), enumerable: false })
    vi.stubGlobal('localStorage', store)
    vi.resetModules()
    const { usePupils: readPupils } = await import('./storage')
    const [pupils] = readPupils()
    expect(pupils?.[0]?.name).toBe(first)
    if (first === 'Stuart') expect(pupils?.length).toBe(4)
    vi.unstubAllGlobals()
  }
  vi.doUnmock('react')
})

it('shows an untouched example pupil in the current language, and a changed one as it is', async () => {
  vi.doMock('react', () => ({ useCallback: (f: unknown) => f, useSyncExternalStore: (_: unknown, read: () => unknown) => read() }))
  const { EXAMPLES } = await import('./examples')
  const changed = { ...EXAMPLES.en[1], name: 'Mine' }
  const store: Record<string, string> = {
    'pupilo.preferences': '{"locale":"pt"}',
    'pupilo.examples': '1',
    'pupilo.pupils': JSON.stringify([EXAMPLES.en[0], changed]),
  }
  Object.defineProperty(store, 'getItem', { value: (key: string) => store[key] ?? null, enumerable: false })
  vi.stubGlobal('localStorage', store)
  vi.resetModules()
  const { usePupils: readPupils } = await import('./storage')
  const [pupils] = readPupils()
  expect(pupils?.map((p) => p.name)).toEqual([EXAMPLES.pt[0].name, 'Mine'])
  vi.unstubAllGlobals()
  vi.doUnmock('react')
})

it("uses the browser's language until the user picks one", async () => {
  const store: Record<string, string> = {}
  Object.defineProperty(store, 'getItem', { value: (key: string) => store[key] ?? null, enumerable: false })
  vi.stubGlobal('localStorage', store)
  vi.stubGlobal('navigator', { language: 'en-US' })
  vi.resetModules()
  const { currentLocale } = await import('./storage')
  expect(currentLocale()).toBe('en')
  vi.unstubAllGlobals()
})

it.each([true, false])('rebuilds legacy badges, including after deleting all examples (still present: %s)', async (present) => {
  const { EXAMPLES } = await import('./examples')
  const { newPupil } = await import('./pupils')
  const items = new Map([
    ['pupilo.pupils', JSON.stringify(present ? EXAMPLES.pt : [])],
    ['pupilo.badges', JSON.stringify(['facts-1', 'exams-1', 'passed-1'])],
  ])
  if (present) items.set('pupilo.examples', '1')
  vi.stubGlobal('localStorage', { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => items.set(key, value) })
  vi.doMock('react', () => ({ useCallback: (f: unknown) => f, useSyncExternalStore: (_: unknown, read: () => unknown) => read() }))
  try {
    vi.resetModules()
    const { useBadges: readBadges, usePupils: readPupils } = await import('./storage')
    expect(readBadges()).toEqual([])
    expect(JSON.parse(items.get('pupilo.badges.legacy') ?? 'null')).toEqual(['facts-1', 'exams-1', 'passed-1'])
    const [, update] = readPupils()
    const own = { ...newPupil('mine', 'Lume', 'Luz', 'blue'), scores: [5] }
    update((pupils) => [...pupils, own])
    expect(readBadges()).toEqual(['exams-1', 'passed-1'])
    update((pupils) => pupils.filter((pupil) => pupil.id !== own.id))
    vi.resetModules()
    const { useBadges: reloaded } = await import('./storage')
    expect(reloaded()).toEqual(['exams-1', 'passed-1'])
  } finally {
    vi.doUnmock('react')
    vi.unstubAllGlobals()
  }
})
