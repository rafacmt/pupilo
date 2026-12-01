'use client'

import { usePathname, useRouter } from 'next/navigation'
import { type ReactNode, useEffect } from 'react'
import { Icon } from '../icons'
import { Stationery, type StationeryName } from '../stationery/Stationery'
import { List, ListRow } from './ListRow'
import { Page } from './Page'
import styles from './SubPages.module.css'

export type SubPage = { href: string; label: string; line?: string; figure?: StationeryName; anchor?: string }

/**
 * A page split into short sub-pages, like a chat app's settings: the title, then a narrow list of the sub-pages, the
 * current one filled, beside the one being read. On `base` the first sub-page shows. Below 900px `base` is the list
 * alone, each row with its drawing and `line`, and a sub-page shows alone, with the way back to the list in the page's top row. With `home`,
 * `base` on a phone is the first sub-page with the rows of the others under it. An old address's `#anchor` opens its sub-page.
 */
export function SubPages({ title, base, pages, home, children }: { title: string; base: string; pages: SubPage[]; home?: boolean; children: ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const index = path === base
  const current = index ? pages[0] : pages.find((p) => p.href === path)

  useEffect(() => {
    const from = pages.find((p) => p.anchor && `#${p.anchor}` === location.hash)
    if (from) router.replace(from.href)
  }, [pages, router])

  return (
    <Page title={title} tabTitle={index ? title : current?.label} up={index ? undefined : { href: base, label: title }}>
      <div className={styles.split} data-index={index || undefined} data-home={home || undefined}>
        <nav className={styles.nav} aria-label={title}>
          <List>
            {pages.map((p) => (
              <ListRow key={p.href} href={p.href} title={p.label} current={p === current} />
            ))}
          </List>
        </nav>
        <nav className={styles.index} aria-label={title}>
          <List divided>
            {(home ? pages.slice(1) : pages).map((p) => (
              <ListRow
                key={p.href}
                href={p.href}
                leading={p.figure && <Stationery name={p.figure} size={32} seated />}
                title={p.label}
                line={p.line}
                trailing={<Icon name="chevron" className={styles.chevron} />}
              />
            ))}
          </List>
        </nav>
        <div className={styles.pane}>{children}</div>
      </div>
    </Page>
  )
}
