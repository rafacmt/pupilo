import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon } from '../icons'
import styles from './Page.module.css'
import { type Tab, Tabs } from './Tabs'

/**
 * A page inside the shell: under 900px a top row with the brand (or, on a pupil's pages, the way back to the
 * shelf), then the header with the title, one optional line and the page's action, the section's tabs, and the
 * content in one column. Header, tabs and content rise once when the section is entered.
 */
export function Page({
  title,
  line,
  action,
  still,
  back,
  tabs,
  wide,
  fill,
  children,
}: {
  title: ReactNode
  line?: ReactNode
  action?: ReactNode
  still?: ReactNode
  back?: boolean
  tabs?: { label: string; items: Tab[] }
  wide?: boolean
  /** Fill the column's height, with the content taking what the header and tabs leave, as the lesson does. */
  fill?: boolean
  children: ReactNode
}) {
  return (
    <main id="content" tabIndex={-1} className={styles.page} data-wide={wide || undefined} data-fill={fill || undefined}>
      <div className={styles.toprow}>
        {back ? (
          <Link className="round" href="/" aria-label="Voltar para a prateleira">
            <Icon name="back" />
          </Link>
        ) : (
          <Link className={styles.brand} href="/">
            Pupilo
          </Link>
        )}
        {!back && action}
      </div>
      <header className={styles.head} data-pupil-head={back || undefined}>
        {still}
        <div>
          <h1 tabIndex={-1}>{title}</h1>
          {line && <p className="muted small">{line}</p>}
        </div>
        {action && <div className={styles.action}>{action}</div>}
      </header>
      {tabs && <Tabs {...tabs} />}
      <div className={styles.body}>{children}</div>
    </main>
  )
}
