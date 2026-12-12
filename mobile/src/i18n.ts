import type { Locale } from '@pupilo/lib/core/locale'
import { usePreferences } from './store'

/** The language the user picked, or the device's until they pick one. The same contract as lib/i18n.ts on the web. */
export const useLocale = (): Locale => usePreferences()[0].locale

/** A component's text in the current language. Both languages must have the same keys. */
export function useText<T>(text: { pt: T; en: NoInfer<T> }): T {
  return text[useLocale()]
}
