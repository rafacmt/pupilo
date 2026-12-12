import { useText } from '../../lib/i18n'
import styles from './LevelMark.module.css'

const STEPS = [1, 2, 3, 4] as const

const TEXT = {
  pt: { level: (level: number, label: string) => `Nível ${level} de 4: ${label}` },
  en: { level: (level: number, label: string) => `Level ${level} of 4: ${label}` },
}

/**
 * A pupil's level as a ring of four parts, one drawn in the pupil's colour, shaded toward ink, per level reached. `label`
 * is its name; `showLabel` writes it beside the ring, and without it the ring names the level in a tooltip on hover or focus,
 * above the ring or, with `below`, under it.
 */
export function LevelMark({ level, label, showLabel, below }: { level: (typeof STEPS)[number]; label: string; showLabel?: boolean; below?: boolean }) {
  const t = useText(TEXT)
  return (
    <span className={styles.mark} tabIndex={showLabel ? undefined : 0} data-below={below || undefined}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        {STEPS.map((step) => (
          <circle
            key={step}
            cx="10"
            cy="10"
            r="7"
            pathLength={4}
            strokeDasharray="0.62 3.38"
            strokeDashoffset={-(step - 1) - 0.19}
            data-on={step <= level || undefined}
          />
        ))}
      </svg>
      <span className={showLabel ? undefined : styles.tip}>{showLabel ? label : t.level(level, label)}</span>
    </span>
  )
}
