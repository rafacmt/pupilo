'use client'

import { useLocale } from '../../lib/i18n'
import { type Origin, originLabel } from '../../lib/origin'
import styles from './OriginMark.module.css'

const PATHS: Record<Origin, string> = {
  spoken: 'M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3',
  typed: 'M5 7h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1V8a1 1 0 011-1zM8 11h.01M12 11h.01M16 11h.01M9 14h6',
  pasted: 'M9 6H7a1 1 0 00-1 1v12a1 1 0 001 1h10a1 1 0 001-1V7a1 1 0 00-1-1h-2M9 4h6v4H9z',
}

/** The small mark that says how a fact was taught: spoken, typed or pasted. With `label`, the word sits beside it. */
export function OriginMark({ how, label = false }: { how: Origin; label?: boolean }) {
  const word = originLabel(how, useLocale())
  return (
    <span className={styles.mark}>
      <svg viewBox="0 0 24 24" role="img" aria-label={label ? undefined : word} aria-hidden={label || undefined}>
        <path d={PATHS[how]} />
      </svg>
      {label && word}
    </span>
  )
}
