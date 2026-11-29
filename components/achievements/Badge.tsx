import type { AchievementId } from '../../lib/achievements'
import styles from './Badge.module.css'
import { SealMark } from './SealMark'
import seal from './SealMark.module.css'
import type { Tier } from './seal'

export type BadgeProps = {
  id: AchievementId
  label: string
  description: string
  tier: Tier
  /** How far the user is towards the next tier. Left out when there is no next tier. */
  progress?: { value: number; next: number }
  /** Only the seal, with the label as hidden text: for a row of earned seals. */
  compact?: boolean
}

/**
 * One achievement. Not earned: a dashed ring on a neutral disc. In progress: the ring fills as an arc. Earned: the
 * seal pressed into a disc of the cover colour, one ring per tier. The state is also written out for screen readers.
 */
export function Badge({ id, label, description, tier, progress, compact }: BadgeProps) {
  const state = tier > 0 ? 'earned' : progress?.value ? 'progress' : 'locked'
  const count = progress?.value ? `${progress.value} de ${progress.next}` : null
  return (
    <div className={styles.badge} data-state={state} data-compact={compact || undefined}>
      <div className={`${styles.disc} ${tier > 0 ? seal.pressed : ''}`}>
        <SealMark id={id} tier={tier} progress={state === 'progress' && progress ? progress.value / progress.next : undefined} />
      </div>
      <div className={compact ? seal.hidden : styles.text}>
        <b>{label}</b>
        <span className={seal.hidden}>
          {tier > 0 ? `. Conquistada, nível ${tier}. ` : state === 'progress' ? '. Em andamento. ' : '. Ainda não conquistada. '}
        </span>
        <span className={styles.description}>{description}</span>
        {count && (
          <span className={styles.count}>
            <span className={seal.hidden}> Progresso: </span>
            {count}
          </span>
        )}
      </div>
    </div>
  )
}
