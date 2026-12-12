import { type CSSProperties, type ReactNode, useContext } from 'react'
import styles from './Card.module.css'
import { InSection } from './Section'

/**
 * A block of a page: a title with an optional section square and count, one optional line, and the body. `mark` is
 * a section colour token, used only by the notebook's four sections. `tone="pupil"` fills it with the pupil's tint,
 * only for the pupil's own call to action. Its title is an `h2`, or an `h3` inside a `Section` (WCAG 1.3.1, 2.4.6).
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
  const Heading = useContext(InSection) ? 'h3' : 'h2'
  return (
    <section className={`${styles.card} ${className ?? ''}`} data-tone={tone}>
      <header>
        <Heading className={styles.title}>
          {mark && <i className={styles.mark} style={{ '--mark': mark } as CSSProperties} aria-hidden="true" />}
          {title}
        </Heading>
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
