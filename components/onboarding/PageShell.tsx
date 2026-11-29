import type { ReactNode } from 'react'
import { Page } from '../shell/Page'
import styles from './PageShell.module.css'

/** A page inside the app shell with no tabs: a title and one column of blocks. */
export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Page title={title}>
      <div className={styles.page}>{children}</div>
    </Page>
  )
}
