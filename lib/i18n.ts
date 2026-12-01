'use client'

import { useEffect } from 'react'
import type { Locale } from './core/locale'
import { usePreferences } from './storage'

/** The language the user picked, or the browser's until they pick one. */
export const useLocale = (): Locale => usePreferences()[0].locale

/** A component's text in the current language. Both languages must have the same keys. */
export function useText<T>(text: { pt: T; en: NoInfer<T> }): T {
  return text[useLocale()]
}

/** Sets the browser tab title from the same language preference as the screen. */
export function usePageTitle(label: string | undefined) {
  useEffect(() => {
    if (!label) return
    const title = `${label} · Pupilo`
    const sync = () => {
      if (document.title !== title) document.title = title
    }
    sync()
    // Next can insert its server title after this screen has hydrated in the browser's language.
    const observer = new MutationObserver(sync)
    observer.observe(document.head, { childList: true, characterData: true, subtree: true })
    return () => observer.disconnect()
  }, [label])
}
