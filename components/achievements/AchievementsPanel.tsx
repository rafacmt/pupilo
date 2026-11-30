import { useText } from '../../lib/i18n'
import { Section } from '../shell/Section'
import styles from './AchievementsPanel.module.css'
import { Badge, type BadgeProps } from './Badge'

const TEXT = {
  pt: { earned: 'Conquistadas', toEarn: 'Para conquistar' },
  en: { earned: 'Earned', toEarn: 'To earn' },
}

/**
 * Every achievement as a grid of medals under a `Section` heading, the earned ones first in their own group. `count` is
 * the section's line, such as "5 de 18 conquistas". While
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
  const t = useText(TEXT)
  const none = badges.every((b) => b.tier === 0)
  return (
    <Section title={heading} line={count && !none ? count : undefined}>
      {none && (
        <div className={styles.empty}>
          <b>{empty.title}</b>
          <span>{empty.text}</span>
        </div>
      )}
      {[
        { title: t.earned, list: badges.filter((b) => b.tier > 0) },
        { title: t.toEarn, list: badges.filter((b) => b.tier === 0) },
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
    </Section>
  )
}
