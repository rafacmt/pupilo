import type { ReactNode } from 'react'
import styles from './PageShell.module.css'

/** The frame of a page inside the app shell: a title and one column. */
export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <h1>{title}</h1>
      </header>
      {children}
    </main>
  )
}
