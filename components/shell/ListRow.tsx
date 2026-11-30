import Link from 'next/link'
import type { ReactNode } from 'react'
import styles from './ListRow.module.css'

/** A list of `ListRow`s. `divided` draws a hairline between rows, from where the text starts to the right edge. */
export function List({ label, divided, children }: { label?: string; divided?: boolean; children: ReactNode }) {
  return (
    <ul className={styles.list} aria-label={label} data-divided={divided || undefined}>
      {children}
    </ul>
  )
}

/**
 * One row: an optional 32px leading slot (a cover, a stationery drawing or an icon), a title on one line, an optional
 * muted line, and a trailing slot (a count, a pill, a button or a `Menu`). With `href` or `onClick` the row is a link
 * or a button; the trailing slot sits outside it, so a button there is never nested in the link. `current` marks the
 * page the row leads to.
 */
export function ListRow({
  leading,
  title,
  line,
  trailing,
  href,
  onClick,
  current,
}: {
  leading?: ReactNode
  title: ReactNode
  line?: ReactNode
  trailing?: ReactNode
  href?: string
  onClick?: () => void
  current?: boolean
}) {
  const body = (
    <>
      {leading && <span className={styles.leading}>{leading}</span>}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {line && <span className={styles.line}>{line}</span>}
      </span>
    </>
  )
  return (
    <li className={styles.row}>
      {href ? (
        <Link className={styles.main} href={href} aria-current={current ? 'page' : undefined}>
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" className={styles.main} onClick={onClick}>
          {body}
        </button>
      ) : (
        <div className={styles.main}>{body}</div>
      )}
      {trailing && <span className={styles.trailing}>{trailing}</span>}
    </li>
  )
}
