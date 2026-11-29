import styles from './AchievementsPanel.module.css'
import { Badge, type BadgeProps } from './Badge'

/**
 * Every achievement as a grid of badges under a heading. `count` is a line such as "5 de 18 conquistas". While
 * nothing is earned, `empty` says how the first one arrives; the grid stays, so the page does not change shape.
 */
export function AchievementsPanel({
  heading,
  count,
  badges,
  empty,
}: {
  heading: string
  count?: string
  badges: BadgeProps[]
  empty: { title: string; text: string }
}) {
  const none = badges.every((b) => b.tier === 0)
  return (
    <section className={styles.panel} aria-label={heading}>
      <div className={styles.head}>
        <h2>{heading}</h2>
        {count && !none && <span className={styles.count}>{count}</span>}
      </div>
      {none && (
        <div className={styles.empty}>
          <b>{empty.title}</b>
          <span>{empty.text}</span>
        </div>
      )}
      <ul className={styles.grid}>
        {badges.map((badge) => (
          <li key={badge.id}>
            <Badge {...badge} />
          </li>
        ))}
      </ul>
    </section>
  )
}
