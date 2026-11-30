'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { DEFAULTS, PREFERENCES_KEY, type Preferences, parsePreferences } from './preferences'
import type { PupilRecord } from './pupils'

const KEY = 'pupilo.pupils'
const listeners = new Set<() => void>()
let cached: { raw: string | null; pupils: PupilRecord[] } = { raw: null, pupils: [] }

function read(): PupilRecord[] {
  const raw = localStorage.getItem(KEY)
  if (raw !== cached.raw) cached = { raw, pupils: raw ? JSON.parse(raw) : [] }
  return cached.pupils
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    removeEventListener('storage', listener)
  }
}

/** The pupils saved in this browser. `null` until the browser storage has been read. */
export function usePupils(): [PupilRecord[] | null, (change: (pupils: PupilRecord[]) => PupilRecord[]) => void] {
  const pupils = useSyncExternalStore(subscribe, read, () => null)
  const update = useCallback((change: (pupils: PupilRecord[]) => PupilRecord[]) => {
    localStorage.setItem(KEY, JSON.stringify(change(read())))
    for (const listener of listeners) listener()
  }, [])
  return [pupils, update]
}

/**
 * Erases everything Pupilo keeps in this browser: every key it writes starts with "pupilo.", so the pupils, the
 * preferences and the voice's mute choice all go. The screens then read an empty store and the default preferences.
 */
export function eraseAll() {
  for (const key of Object.keys(localStorage)) if (key.startsWith('pupilo.')) localStorage.removeItem(key)
  apply(DEFAULTS)
  for (const listener of [...listeners, ...preferenceListeners]) listener()
}

function apply(p: Preferences) {
  const root = document.documentElement
  if (p.theme === 'system') delete root.dataset.theme
  else root.dataset.theme = p.theme
  if (p.motion === 'reduce') root.dataset.motion = 'reduce'
  else delete root.dataset.motion
  if (p.text) root.dataset.text = String(p.text)
  else delete root.dataset.text
}

const preferenceListeners = new Set<() => void>()
let cachedPreferences: { raw: string | null; preferences: Preferences } = { raw: null, preferences: DEFAULTS }

function readPreferences(): Preferences {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(PREFERENCES_KEY)
  } catch {}
  if (raw !== cachedPreferences.raw) cachedPreferences = { raw, preferences: parsePreferences(raw) }
  return cachedPreferences.preferences
}

const subscribePreferences = (listener: () => void) => {
  preferenceListeners.add(listener)
  return () => preferenceListeners.delete(listener)
}

/** The preferences of this browser and a setter that stores one change and applies it at once. */
export function usePreferences(): [Preferences, (change: Partial<Preferences>) => void] {
  const preferences = useSyncExternalStore(subscribePreferences, readPreferences, () => DEFAULTS)
  const set = useCallback((change: Partial<Preferences>) => {
    const next = { ...readPreferences(), ...change }
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next))
    } catch {}
    apply(next)
    for (const listener of preferenceListeners) listener()
  }, [])
  return [preferences, set]
}
