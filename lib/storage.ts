'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { type AchievementId, badgesOf } from './badges'
import type { Locale } from './core/locale'
import { EXAMPLES, isExample } from './examples'
import { DEFAULTS, PREFERENCES_KEY, type Preferences, parsePreferences } from './preferences'
import type { PupilRecord } from './pupils'

const KEY = 'pupilo.pupils'
const BADGES_KEY = 'pupilo.badges'
const EXAMPLES_KEY = 'pupilo.examples'
const NO_BADGES: AchievementId[] = []
const listeners = new Set<() => void>()
let cached: { raw: string | null; locale: Locale | null; pupils: PupilRecord[] } = { raw: null, locale: null, pupils: [] }
let seeded = false

/**
 * Each browser gets the example pupils once, after any pupils it already keeps, and `pupilo.examples` remembers it, so
 * a deleted example stays deleted; it runs once per page load, so "Apagar tudo" leaves the shelf empty until a reload.
 */
function seed() {
  seeded = true
  if (localStorage.getItem(EXAMPLES_KEY) !== null) return
  localStorage.setItem(EXAMPLES_KEY, '1')
  const kept: PupilRecord[] = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  if (!kept.some(isExample)) localStorage.setItem(KEY, JSON.stringify([...kept, ...EXAMPLES[currentLocale()]]))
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
  const raw = localStorage.getItem(KEY)
  const locale = currentLocale()
  if (raw !== cached.raw || locale !== cached.locale) cached = { raw, locale, pupils: inLocale(raw ? JSON.parse(raw) : [], locale) }
  return cached.pupils
}

let cachedBadges: { kept: string | null; pupils: PupilRecord[]; badges: AchievementId[] } = { kept: null, pupils: cached.pupils, badges: NO_BADGES }

function readBadges(): AchievementId[] {
  const pupils = read()
  let kept = localStorage.getItem(BADGES_KEY)
  if (kept !== cachedBadges.kept || pupils !== cachedBadges.pupils) {
    let stored: { personal?: unknown } | null = null
    try {
      stored = JSON.parse(kept ?? 'null')
    } catch {}
    const badges = badgesOf(pupils, stored?.personal)
    // The old array included example badges without recording which pupil earned them.
    if (Array.isArray(stored)) {
      if (kept && !localStorage.getItem('pupilo.badges.legacy')) localStorage.setItem('pupilo.badges.legacy', kept)
      kept = JSON.stringify({ personal: badges })
      localStorage.setItem(BADGES_KEY, kept)
    }
    cachedBadges = { kept, pupils, badges }
  }
  return cachedBadges.badges
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    removeEventListener('storage', listener)
  }
}

/** The user's badges: the ones stored in this browser and the ones a pupil reaches now. */
export const useBadges = () => useSyncExternalStore(subscribe, readBadges, () => NO_BADGES)

/** The pupils saved in this browser. `null` until the browser storage has been read. */
export function usePupils(): [PupilRecord[] | null, (change: (pupils: PupilRecord[]) => PupilRecord[]) => void] {
  const pupils = useSyncExternalStore(subscribe, read, () => null)
  const update = useCallback((change: (pupils: PupilRecord[]) => PupilRecord[]) => {
    // The badges are read before the change and stored after it, so deleting the pupil that earned one keeps it.
    const badges = readBadges()
    const next = change(read())
    localStorage.setItem(KEY, JSON.stringify(next))
    localStorage.setItem(BADGES_KEY, JSON.stringify({ personal: badgesOf(next, badges) }))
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
  apply(readPreferences())
  for (const listener of [...listeners, ...preferenceListeners]) listener()
}

function apply(p: Preferences) {
  const root = document.documentElement
  if (p.theme === 'system') delete root.dataset.theme
  else root.dataset.theme = p.theme
  if (p.contrast === 'high') root.dataset.contrast = 'high'
  else delete root.dataset.contrast
  if (p.motion === 'reduce') root.dataset.motion = 'reduce'
  else delete root.dataset.motion
  if (p.text) root.dataset.text = String(p.text)
  else delete root.dataset.text
  root.lang = p.locale === 'pt' ? 'pt-BR' : 'en'
}

const preferenceListeners = new Set<() => void>()
let cachedPreferences: { raw: string | null | undefined; preferences: Preferences } = { raw: undefined, preferences: DEFAULTS }

function readPreferences(): Preferences {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(PREFERENCES_KEY)
  } catch {}
  if (raw !== cachedPreferences.raw) cachedPreferences = { raw, preferences: parsePreferences(raw, navigator.language) }
  return cachedPreferences.preferences
}

const subscribePreferences = (listener: () => void) => {
  preferenceListeners.add(listener)
  return () => preferenceListeners.delete(listener)
}

/** The language in use, for code outside React that runs in the browser. */
export const currentLocale = () => readPreferences().locale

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
