import styles from './AchievementsPanel.module.css'
import { Badge, type BadgeProps } from './Badge'

/**
 * Every achievement as a grid of medals under a heading, the earned ones first in their own group. `count` is a line such as "5 de 18 conquistas". While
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
      {[
        { title: 'Conquistadas', list: badges.filter((b) => b.tier > 0) },
        { title: 'Para conquistar', list: badges.filter((b) => b.tier === 0) },
      ].map(
        ({ title, list }) =>
          list.length > 0 && (
            <section key={title} className={styles.group} aria-label={title}>
              {!none && <h3>{title}</h3>}
              <ul className={styles.grid}>
                {list.map((badge) => (
                  <li key={badge.id}>
                    <Badge {...badge} />
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
    </section>
  )
}
