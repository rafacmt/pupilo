'use client'

import { useCallback, useSyncExternalStore } from 'react'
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
