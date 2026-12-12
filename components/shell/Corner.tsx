'use client'

import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { useLocale, useText } from '../../lib/i18n'
import { usePreferences } from '../../lib/storage'
import { Icon } from '../icons'
import styles from './Corner.module.css'

/** The flags are national colours, the one place a fixed colour stands for something no token covers. */
export function Flag({ locale, className }: { locale: 'pt' | 'en' | 'es'; className?: string }) {
  return (
    <svg viewBox="0 0 20 14" className={`${styles.flag} ${className ?? ''}`} aria-hidden="true">
      {locale === 'es' ? (
        <>
          <rect width="20" height="14" fill="#aa151b" />
          <rect y="3.5" width="20" height="7" fill="#f1bf00" />
        </>
      ) : locale === 'pt' ? (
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

/** The new theme grows as a circle from the button (`::view-transition` in `globals.css`); at once under reduced motion. */
function switchTheme(apply: () => void, from: Element, reduce: boolean) {
  if (!document.startViewTransition || reduce || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()
  const root = document.documentElement
  root.dataset.themeMove = ''
  const move = document.startViewTransition(() => flushSync(apply))
  move.ready
    .then(() => {
      const box = from.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height / 2
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
  move.finished.finally(() => delete root.dataset.themeMove)
}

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
      onClick={(e) => switchTheme(() => set({ theme: dark ? 'light' : 'dark' }), e.currentTarget, preferences.motion === 'reduce')}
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
