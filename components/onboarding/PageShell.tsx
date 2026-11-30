import Link from 'next/link'
import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon'
import styles from './PageShell.module.css'

/** The arrow of every back button. */
export const BackArrow = () => <Icon name="arrow_back" />

/** The frame of a secondary page: a way back to the shelf, a title with an optional action at its right, and one column. */
export function PageShell({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Link className="round" href="/" aria-label="Voltar para a prateleira" data-tip="Voltar" data-tip-place="below start">
          <BackArrow />
        </Link>
        <h1>{title}</h1>
        {action}
      </header>
      {children}
    </main>
  )
}
