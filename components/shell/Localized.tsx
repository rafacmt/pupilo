'use client'

import { useText } from '../../lib/i18n'

/** A line of text in the current language, for a server page that cannot read the preference. */
export function Localized(text: { pt: string; en: string }) {
  return useText(text)
}
