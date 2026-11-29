import type { CSSProperties } from 'react'
import styles from './TeacherTitle.module.css'

/**
 * The user's title, such as "Monitor", with a line under it and, while there is a next title, how far it is:
 * `progress` counts achievements, never days.
 */
export function TeacherTitle({ title, caption, progress }: { title: string; caption: string; progress?: { value: number; next: number; label: string } }) {
  return (
    <div className={styles.title}>
      <p className={styles.name}>{title}</p>
      <p className={styles.caption}>{caption}</p>
      {progress && (
        <div className={styles.next}>
          <span
            className={styles.bar}
            style={{ '--score': Math.min(1, progress.value / progress.next) } as CSSProperties}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.next}
            aria-valuenow={progress.value}
            aria-label={progress.label}
          />
          <span className={styles.label}>{progress.label}</span>
        </div>
      )}
    </div>
  )
}
