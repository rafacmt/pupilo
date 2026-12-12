'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useLocale, usePageTitle } from '../../lib/i18n'
import { Icon } from '../icons'
import { ButtonLink } from '../ui/Button'
import styles from './Page.module.css'
import { type Tab, Tabs } from './Tabs'

const TEXT = { pt: { back: 'Voltar para a prateleira' }, en: { back: 'Back to the shelf' } }

/**
 * A page inside the shell: under 900px a top row with the brand (or, on a pupil's pages, the way back to the
 * shelf, or with `up` the way back to the page above, which then names the page on screen in place of the title), then the header with the title, one optional line and the page's action, the section's tabs, and the
 * content in one column. Header, tabs and content rise once when the section is entered.
 */
export function Page({
  title,
  tabTitle,
  line,
  action,
  still,
  back,
  up,
  tabs,
  fill,
  children,
}: {
  title: string | { pt: string; en: string }
  tabTitle?: string
  line?: ReactNode
  action?: ReactNode
  still?: ReactNode
  back?: boolean
  up?: { href: string; label: string }
  tabs?: { label: string; items: Tab[] }
  /** Fill the column's height, with the content taking what the header and tabs leave, as the lesson does. */
  fill?: boolean
  children: ReactNode
}) {
  const locale = useLocale()
  const t = TEXT[locale]
  const heading = typeof title === 'string' ? title : title[locale]
  usePageTitle(tabTitle ?? heading)
  return (
    <main id="content" tabIndex={-1} className={styles.page} data-fill={fill || undefined}>
      <div className={styles.toprow}>
        {back ? (
          <Link className="round" href="/app" aria-label={t.back}>
            <Icon name="back" />
          </Link>
        ) : up ? (
          <ButtonLink variant="quiet" className={styles.up} href={up.href}>
            <Icon name="back" />
            {up.label}
          </ButtonLink>
        ) : (
          <Link className={styles.brand} href="/app">
            Pupilo
          </Link>
        )}
        {!back && action}
      </div>
      <header className={styles.head} data-pupil-head={back || undefined} data-up={up ? true : undefined}>
        {still}
        <div>
          <h1 tabIndex={-1}>{heading}</h1>
          {line && <p className="muted small">{line}</p>}
        </div>
        {action && <div className={styles.action}>{action}</div>}
      </header>
      {tabs && <Tabs {...tabs} />}
      <div className={styles.body}>{children}</div>
    </main>
  )
}
