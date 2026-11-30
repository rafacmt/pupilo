import type { CSSProperties, ReactNode } from 'react'
import styles from './Card.module.css'

/**
 * A block of a page: a title with an optional section square and count, one optional line, and the body. `mark` is
 * a section colour token, used only by the notebook's four sections. `tone="pupil"` fills it with the pupil's tint,
 * only for the pupil's own call to action.
 */
export function Card({
  title,
  mark,
  count,
  line,
  tone,
  className,
  children,
}: {
  title: string
  mark?: string
  count?: number
  line?: ReactNode
  tone?: 'pupil'
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`${styles.card} ${className ?? ''}`} data-tone={tone}>
      <header>
        <h2>
          {mark && <i className={styles.mark} style={{ '--mark': mark } as CSSProperties} aria-hidden="true" />}
          {title}
        </h2>
        {count !== undefined && <span className={styles.count}>{count}</span>}
        {line && <p className="muted small">{line}</p>}
      </header>
      {children}
    </section>
  )
}

/** In place of a card's body or a whole page: what will appear here and what makes it appear, on dotted paper. */
export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: ReactNode; action?: ReactNode }) {
  return (
    <div className={`${styles.empty} paper`}>
      <span className={styles.tile}>{icon}</span>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  )
}
