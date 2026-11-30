import type { AchievementId } from '../../lib/achievements'
import { useText } from '../../lib/i18n'
import styles from './Badge.module.css'
import { Medal } from './Medal'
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

const TEXT = {
  pt: {
    of: (value: number, next: number) => `${value} de ${next}`,
    earned: '. Conquistada. ',
    progress: '. Em andamento. ',
    locked: '. Ainda não conquistada. ',
    progressLabel: ' Progresso: ',
  },
  en: {
    of: (value: number, next: number) => `${value} of ${next}`,
    earned: '. Earned. ',
    progress: '. In progress. ',
    locked: '. Not earned yet. ',
    progressLabel: ' Progress: ',
  },
}

/**
 * One achievement as a row: its medal, then its name, what earns it and how far along it is. Not earned: a paper cut-out. In progress: an arc in the medal's colour round the
 * disc. Earned: the medal in its colour, with the tier's finish. The state is also written out for screen readers.
 */
export function Badge({ id, label, description, tier, progress, compact }: BadgeProps) {
  const t = useText(TEXT)
  const state = tier > 0 ? 'earned' : progress?.value ? 'progress' : 'locked'
  const count = progress?.value ? t.of(progress.value, progress.next) : null
  return (
    <div className={styles.badge} data-state={state} data-compact={compact || undefined}>
      <div className={styles.disc}>
        <Medal id={id} tier={tier} progress={state === 'progress' && progress ? progress.value / progress.next : undefined} />
      </div>
      <div className={compact ? seal.hidden : styles.text}>
        <b>{label}</b>
        <span className={seal.hidden}>{tier > 0 ? t.earned : state === 'progress' ? t.progress : t.locked}</span>
        <span className={styles.description}>{description}</span>
        {count && (
          <span className={styles.count}>
            <span className={seal.hidden}>{t.progressLabel}</span>
            {count}
          </span>
        )}
      </div>
    </div>
  )
}
