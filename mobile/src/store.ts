import type { Locale } from '@pupilo/lib/core/locale'
import { EXAMPLES, isExample } from '@pupilo/lib/examples'
import { PREFERENCES_KEY, type Preferences, parsePreferences } from '@pupilo/lib/preferences'
import type { PupilRecord } from '@pupilo/lib/pupils'
import { getLocales } from 'expo-localization'
import Storage from 'expo-sqlite/kv-store'
import { useCallback, useSyncExternalStore } from 'react'

// ponytail: a port of lib/storage.ts over expo-sqlite's synchronous key-value store, with the same keys. Badges are
// left out until a screen needs them. Extract the shared seed/inLocale logic once a third copy would appear.
const KEY = 'pupilo.pupils'
const EXAMPLES_KEY = 'pupilo.examples'
const listeners = new Set<() => void>()
let cached: { raw: string | null; locale: Locale | null; pupils: PupilRecord[] } = { raw: null, locale: null, pupils: [] }
let seeded = false

/** The device gets the example pupils once, after any pupils it already keeps; a deleted example stays deleted. */
function seed() {
  seeded = true
  if (Storage.getItemSync(EXAMPLES_KEY) !== null) return
  Storage.setItemSync(EXAMPLES_KEY, '1')
  const kept: PupilRecord[] = JSON.parse(Storage.getItemSync(KEY) ?? '[]')
  if (!kept.some(isExample)) Storage.setItemSync(KEY, JSON.stringify([...kept, ...EXAMPLES[readPreferences().locale]]))
}

/** An example the user never changed follows the language: it is swapped for the same example in the current one. */
function inLocale(pupils: PupilRecord[], locale: Locale): PupilRecord[] {
  const other = EXAMPLES[locale === 'pt' ? 'en' : 'pt']
  return pupils.map((p) => {
    if (!isExample(p)) return p
    const i = other.findIndex((e) => e.id === p.id)
    return i >= 0 && JSON.stringify(other[i]) === JSON.stringify(p) ? EXAMPLES[locale][i] : p
  })
}

function read(): PupilRecord[] {
  if (!seeded) seed()
  const raw = Storage.getItemSync(KEY)
  const locale = readPreferences().locale
  if (raw !== cached.raw || locale !== cached.locale) cached = { raw, locale, pupils: inLocale(raw ? JSON.parse(raw) : [], locale) }
  return cached.pupils
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The pupils saved on this device, and a setter that stores one change. */
export function usePupils(): [PupilRecord[], (change: (pupils: PupilRecord[]) => PupilRecord[]) => void] {
  const pupils = useSyncExternalStore(subscribe, read)
  const update = useCallback((change: (pupils: PupilRecord[]) => PupilRecord[]) => {
    Storage.setItemSync(KEY, JSON.stringify(change(read())))
    for (const listener of listeners) listener()
  }, [])
  return [pupils, update]
}

let cachedPreferences: { raw: string | null | undefined; preferences: Preferences } | null = null

function readPreferences(): Preferences {
  const raw = Storage.getItemSync(PREFERENCES_KEY)
  if (raw !== cachedPreferences?.raw) cachedPreferences = { raw, preferences: parsePreferences(raw, getLocales()[0]?.languageTag) }
  return cachedPreferences.preferences
}

/** The preferences of this device and a setter that stores one change. A new language also swaps untouched examples. */
export function usePreferences(): [Preferences, (change: Partial<Preferences>) => void] {
  const preferences = useSyncExternalStore(subscribe, readPreferences)
  const set = useCallback((change: Partial<Preferences>) => {
    Storage.setItemSync(PREFERENCES_KEY, JSON.stringify({ ...readPreferences(), ...change }))
    for (const listener of listeners) listener()
  }, [])
  return [preferences, set]
}

const MUTED = 'pupilo.muted'
const readVoice = () => Storage.getItemSync(MUTED) === '0'

/** Whether the pupil reads its replies aloud, off until the user turns it on; the web's `pupilo.muted` key. */
export function useVoice(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, readVoice)
  const set = useCallback((next: boolean) => {
    Storage.setItemSync(MUTED, next ? '0' : '1')
    for (const listener of listeners) listener()
  }, [])
  return [on, set]
}

/** Changes one pupil as it is stored now, so a slow request never overwrites what was saved meanwhile. */
export function useWrite() {
  const [, update] = usePupils()
  return useCallback(
    (id: string, change: (pupil: PupilRecord) => PupilRecord) => update((pupils) => pupils.map((p) => (p.id === id ? change(p) : p))),
    [update],
  )
}

/** Removes every `pupilo.` key from this device: the pupils, the preferences and the voice choice. */
export function eraseAll() {
  for (const key of Storage.getAllKeysSync()) if (key.startsWith('pupilo.')) Storage.removeItemSync(key)
  for (const listener of listeners) listener()
}
