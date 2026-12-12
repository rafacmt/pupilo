import { createContext, type ReactNode } from 'react'
import styles from './Section.module.css'

/** True inside a `Section`, so a `Card` there titles itself one level below the section's `h2`. */
export const InSection = createContext(false)

/**
 * A part of a page with no box around it: a title, one optional muted line, one optional action at the right of the
 * title (a quiet button or a `Menu`), and the body. Sections that follow each other are divided by a hairline.
 */
export function Section({ title, line, action, children }: { title: string; line?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <header className={styles.head}>
        <h2>{title}</h2>
        {action && <div className={styles.action}>{action}</div>}
        {line && <p>{line}</p>}
      </header>
      <InSection value>{children}</InSection>
    </section>
  )
}
