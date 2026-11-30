import Link from 'next/link'
import type { ReactNode } from 'react'
import styles from './PageShell.module.css'

/** The frame of a secondary page: a way back to the shelf, a title, and one column. */
/** The arrow of every back button. */
export const BackArrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
)

export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Link className="round" href="/" aria-label="Voltar para a prateleira" data-tip="Voltar">
          <BackArrow />
        </Link>
        <h1>{title}</h1>
      </header>
      {children}
    </main>
  )
}
