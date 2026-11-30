'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useText } from '../../lib/i18n'
import styles from './Tabs.module.css'

export type Tab = { href: string; label: string }

const SECTIONS = { pt: (of: string) => `Seções de ${of}`, en: (of: string) => `${of} sections` }

/** The pages of one section as links in a pill; the current one is marked, and scrolled into view on load. */
export function Tabs({ label, items }: { label: string; items: Tab[] }) {
  const path = usePathname()
  const nav = useRef<HTMLElement>(null)
  const sections = useText(SECTIONS)

  useEffect(() => {
    const box = nav.current
    const link = box?.querySelector<HTMLElement>('[aria-current]')
    if (box && link) box.scrollLeft = link.offsetLeft - (box.clientWidth - link.clientWidth) / 2
  }, [])

  return (
    <nav ref={nav} className={styles.tabs} aria-label={sections(label)}>
      <ul>
        {items.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={path === t.href ? 'page' : undefined}>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
