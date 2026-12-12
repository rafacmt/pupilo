'use client'

import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { useLocale, useText } from '../../lib/i18n'
import { reducedMotion } from '../../lib/preferences'
import { usePreferences } from '../../lib/storage'
import { Icon } from '../icons'
import { IconButton } from '../ui/IconButton'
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

function revealTheme(button: HTMLElement, apply: () => void) {
  if (!document.startViewTransition || reducedMotion()) return apply()
  const rect = button.getBoundingClientRect()
  const x = rect.x + rect.width / 2
  const y = rect.y + rect.height / 2
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const root = document.documentElement
  root.dataset.themeMove = ''
  const transition = document.startViewTransition(() => flushSync(apply))
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [0, radius].map((r) => `circle(${r}px at ${x}px ${y}px)`) },
        {
          duration: 480,
          easing: 'cubic-bezier(0.65,0,0.35,1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {})
  transition.finished.finally(() => {
    delete root.dataset.themeMove
  })
}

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
    <IconButton
      className={`${styles.button} ${className ?? ''}`}
      label={dark ? t.light : t.dark}
      onClick={(e) => revealTheme(e.currentTarget, () => set({ theme: dark ? 'light' : 'dark' }))}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </IconButton>
  )
}

/** The flag of the language in use; a click changes to the other one. Its name is in the language it leads to. */
export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale()
  const [, set] = usePreferences()
  const other = locale === 'pt' ? 'en' : 'pt'
  return (
    <IconButton
      className={`${styles.button} ${className ?? ''}`}
      lang={other === 'pt' ? 'pt-BR' : 'en'}
      label={other === 'pt' ? 'Mudar para português' : 'Switch to English'}
      onClick={() => set({ locale: other })}
    >
      <Flag locale={locale} />
    </IconButton>
  )
}
