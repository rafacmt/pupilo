'use client'

import { useSyncExternalStore } from 'react'
import { useLocale, useText } from '../../lib/i18n'
import { usePreferences } from '../../lib/storage'
import { Icon } from '../icons'
import styles from './Corner.module.css'

/** The flags are national colours, the one place a fixed colour stands for something no token covers. */
export function Flag({ locale }: { locale: 'pt' | 'en' }) {
  return (
    <svg viewBox="0 0 20 14" className={styles.flag} aria-hidden="true">
      {locale === 'pt' ? (
        <>
          <rect width="20" height="14" fill="#009c3b" />
          <path d="M10 1.6L18 7l-8 5.4L2 7z" fill="#ffdf00" />
          <circle cx="10" cy="7" r="3.1" fill="#002776" />
          <path d="M7.1 6.3c1.9-.5 4-.2 5.8.9" fill="none" className={styles.band} />
        </>
      ) : (
        <>
          <rect width="20" height="14" fill="#fff" />
          {[0, 2, 4, 6, 8, 10, 12].map((i) => (
            <rect key={i} y={(i * 14) / 13} width="20" height={14 / 13} fill="#b22234" />
          ))}
          <rect width="8.5" height={98 / 13} fill="#3c3b6e" />
        </>
      )}
    </svg>
  )
}

const darkQuery = '(prefers-color-scheme: dark)'
const subscribeDark = (listener: () => void) => {
  const query = matchMedia(darkQuery)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

const TEXT = { pt: { light: 'Usar tema claro', dark: 'Usar tema escuro' }, en: { light: 'Use light theme', dark: 'Use dark theme' } }

/** Light or dark at once, over "Sistema": the same theme preference "Aparência" sets. */
export function ThemeToggle({ className }: { className?: string }) {
  const [preferences, set] = usePreferences()
  const systemDark = useSyncExternalStore(
    subscribeDark,
    () => matchMedia(darkQuery).matches,
    () => false,
  )
  const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark)
  const t = useText(TEXT)
  return (
    <button
      type="button"
      className={`icon ${styles.button} ${className ?? ''}`}
      aria-label={dark ? t.light : t.dark}
      onClick={() => set({ theme: dark ? 'light' : 'dark' })}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  )
}

/** The flag of the language in use; a click changes to the other one. Its name is in the language it leads to. */
export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale()
  const [, set] = usePreferences()
  const other = locale === 'pt' ? 'en' : 'pt'
  return (
    <button
      type="button"
      className={`icon ${styles.button} ${className ?? ''}`}
      lang={other === 'pt' ? 'pt-BR' : 'en'}
      aria-label={other === 'pt' ? 'Mudar para português' : 'Switch to English'}
      onClick={() => set({ locale: other })}
    >
      <Flag locale={locale} />
    </button>
  )
}
