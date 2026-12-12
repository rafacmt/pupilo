import Link from 'next/link'
import type { ReactNode } from 'react'
import styles from './Escola.module.css'

/** The frame of escola.usepupilo.com: the brand, where you are, who you are, then the page. */
export function EscolaShell({ crumbs, me, children }: { crumbs?: { label: string; value: string; href?: string }[]; me?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.bar}>
        <Link className={styles.brand} href="/escola">
          Pupilo Escola
        </Link>
        {crumbs?.map((c) =>
          c.href ? (
            <Link key={c.label} className={styles.crumb} href={c.href}>
              <small>{c.label}</small>
              {c.value}
            </Link>
          ) : (
            <span key={c.label} className={styles.crumb}>
              <small>{c.label}</small>
              {c.value}
            </span>
          ),
        )}
        {me && <span className={styles.me}>{me}</span>}
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  )
}
