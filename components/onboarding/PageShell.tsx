import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon'
import styles from './PageShell.module.css'

/** The frame of a secondary page: a way back to the shelf, a title, and one column. */
/** The arrow of every back button. */
export const BackArrow = () => <Icon name="arrow_back" />

export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Link className="round" href="/" aria-label="Voltar para a prateleira" data-tip="Voltar" data-tip-place="below start">
          <BackArrow />
        </Link>
        <h1>{title}</h1>
      </header>
      {children}
    </main>
  )
}
