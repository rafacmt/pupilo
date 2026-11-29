'use client'

import { useEffect } from 'react'
import type { AchievementId } from '../../lib/achievements'
import styles from './AchievementMoment.module.css'
import { SealMark } from './SealMark'
import seal from './SealMark.module.css'
import type { Tier } from './seal'

/** How long a moment stays, in milliseconds: the seal lands and presses in the first 400, the card leaves in the last 240. */
export const MOMENT_MS = 3600

/**
 * What shows when an achievement is earned: the seal comes down, presses, a line names it, and the card leaves.
 * It fills its positioned parent and takes no clicks. `onDone` is called once, after `MOMENT_MS`, by a timer,
 * because reduced motion stops the animations and their end events.
 */
export function AchievementMoment({ id, tier, title, detail, onDone }: { id: AchievementId; tier: Tier; title: string; detail?: string; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, MOMENT_MS)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div className={styles.moment} role="status">
      <div className={styles.card}>
        <div className={`${styles.disc} ${seal.pressed}`}>
          <SealMark id={id} tier={tier} />
        </div>
        <p className={styles.text}>
          <b>{title}</b>
          {detail && <span>{detail}</span>}
        </p>
      </div>
    </div>
  )
}
