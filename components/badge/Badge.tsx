import type { CSSProperties, ReactNode } from 'react'
import { type AchievementId, tierOf } from '../../lib/achievements'
import styles from './Badge.module.css'

/** The mark of each badge, drawn after the item it releases. */
const GLYPHS: Record<AchievementId, ReactNode> = {
  'facts-1': <path d="M8.5 3h7v18L12 17.5 8.5 21z" />,
  'exams-1': <path d="M4 7.5h16l-4.5 4.5 4.5 4.5H4z" />,
  spoken: <path d="M5 7h14v2.5h-1.2L16 16l-1.8-6.5H9.8L8 16 6.2 9.5H5z" />,
  'facts-2': (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="7" cy="12.5" r="4" />
      <circle cx="17" cy="12.5" r="4" />
      <path d="M11 12.5h2" />
    </g>
  ),
  'passed-1': <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />,
  'doubts-1': <path d="M12 20s-7.5-4.6-7.5-10A4 4 0 0 1 12 8a4 4 0 0 1 7.5 2c0 5.4-7.5 10-7.5 10z" />,
  detective: (
    <>
      <circle cx="6.5" cy="10.5" r="2" />
      <circle cx="10.2" cy="7" r="2" />
      <circle cx="13.8" cy="7" r="2" />
      <circle cx="17.5" cy="10.5" r="2" />
      <path d="M12 11.5c3 0 5 3 5 5.2 0 1.8-1.6 2.3-2.8 1.8-1.4-.6-3-.6-4.4 0-1.2.5-2.8 0-2.8-1.8 0-2.2 2-5.2 5-5.2z" />
    </>
  ),
  reviser: <path d="m4 20 1.2-4.8L15.5 5l3.5 3.5L8.8 18.8zM16.8 3.7l3.5 3.5 1-1a1.5 1.5 0 0 0 0-2.1l-1.4-1.4a1.5 1.5 0 0 0-2.1 0z" />,
  'doubts-3': <path d="M2.5 9h19v2H21v2.5a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3V11h-2v2.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V11h-.5z" />,
  'doubts-2': <path d="M2 8.5 11 10v2.5a3.5 3.5 0 0 1-7 0V11zM22 8.5 13 10v2.5a3.5 3.5 0 0 0 7 0V11z" />,
  'passed-2': (
    <>
      <path d="M6.5 16 13 5.5 17.5 16z" />
      <rect x="4.5" y="16" width="15" height="4" rx="2" />
      <circle cx="13.3" cy="4.7" r="2.2" />
    </>
  ),
  'passed-3': (
    <g fill="none" stroke="currentColor">
      <rect x="4.5" y="3.5" width="15" height="17" rx="3" strokeWidth="2" />
      <rect x="7.8" y="6.8" width="8.4" height="10.4" rx="1" strokeWidth="1.4" strokeDasharray="2 1.6" />
    </g>
  ),
  'exams-2': (
    <>
      <path d="M8 8.5h9V13a4.5 4.5 0 0 1-9 0z" />
      <path d="M3 5.5 21 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'facts-3': (
    <>
      <circle cx="12" cy="12" r="5" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3" fill="none" stroke="currentColor" strokeWidth="1.8" transform="rotate(-20 12 12)" />
    </>
  ),
  'exams-3': <path d="M2 9.5 11 8.5 10 15H5zM22 9.5 13 8.5 14 15h5z" />,
}

/** The six sides of the hexagon, each a strip between the two faces: together they are the medal's edge. */
const SIDES = [0, 1, 2, 3, 4, 5]

/**
 * The medal of one badge. Earned, it is a hexagonal prism in the metal of its level, bronze, silver or gold, with
 * the badge's mark pressed on both faces, that turns and catches the light. Before that it is only its outline, with no mark: what the badge is stays unseen.
 * Decorative, so the text beside it names the badge.
 */
export function Badge({ id, earned }: { id: AchievementId; earned: boolean }) {
  const tier = tierOf(id) ?? 'gold'
  if (!earned) return <div className={styles.silhouette} aria-hidden="true" />
  const face = (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {GLYPHS[id]}
    </svg>
  )
  return (
    <div className={styles.badge} data-tier={tier} aria-hidden="true">
      <div className={styles.coin}>
        {SIDES.map((i) => (
          <i key={i} className={styles.edge} style={{ '--i': i } as CSSProperties} />
        ))}
        <div className={styles.back}>{face}</div>
        <div className={styles.front}>{face}</div>
      </div>
    </div>
  )
}
