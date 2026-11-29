'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { usePupils } from '../../lib/storage'
import styles from './AppShell.module.css'

const SECTIONS = [
  { href: '/', label: 'Prateleira', icon: 'M5 4h3v13H5zM10 4h3v13h-3zM15.5 5.5l2.9-.8 3.3 12.6-2.9.8zM3 20h18' },
  { href: '/me', label: 'Progresso', icon: 'M4 20V10M10 20V4M16 20v-7M3 20h18' },
  { href: '/preferences', label: 'Ajustes', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4' },
]

const within = (path: string, href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`))

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

/**
 * The frame of every page but the lesson, the first run and /site: a side menu on wide screens, with each pupil
 * under the shelf, and a bar of the three sections at the bottom on narrow ones. Hidden when printing.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const [pupils] = usePupils()
  if (path === '/' && !pupils?.length) return children

  return (
    <div className={styles.app}>
      <nav className={styles.side} aria-label="Menu">
        <span className={styles.brand}>Pupilo</span>
        {SECTIONS.map((s) => (
          <div key={s.href} className={styles.group}>
            <Link href={s.href} className={styles.item} aria-current={within(path, s.href) ? 'page' : undefined}>
              <Icon d={s.icon} />
              {s.label}
            </Link>
            {s.href === '/' && (
              <ul className={styles.pupils}>
                {pupils?.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/pupils/${p.id}`}
                      data-pupil={p.color}
                      className={styles.pupil}
                      aria-current={within(path, `/pupils/${p.id}`) ? 'page' : undefined}
                    >
                      {p.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </nav>
      <div className={styles.content}>{children}</div>
      <nav className={styles.bar} aria-label="Menu">
        {SECTIONS.map((s) => (
          <Link key={s.href} href={s.href} aria-current={within(path, s.href) ? 'page' : undefined}>
            <Icon d={s.icon} />
            {s.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
