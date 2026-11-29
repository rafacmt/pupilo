'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './Tabs.module.css'

/** The pages of one section, as a row of links over the page; the current one is marked. */
export function Tabs({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const path = usePathname()
  return (
    <nav className={styles.tabs} aria-label={label}>
      {items.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
