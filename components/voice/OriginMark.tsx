'use client'

import { useLocale } from '../../lib/i18n'
import { type Origin, originLabel } from '../../lib/origin'
import { SYMBOL_VIEWBOX, SYMBOLS } from '../symbols'
import styles from './OriginMark.module.css'

/** The small mark that says how a fact was taught: spoken, typed or pasted. With `label`, the word sits beside it. */
export function OriginMark({ how, label = false }: { how: Origin; label?: boolean }) {
  const word = originLabel(how, useLocale())
  return (
    <span className={styles.mark}>
      <svg viewBox={SYMBOL_VIEWBOX} role="img" aria-label={label ? undefined : word} aria-hidden={label || undefined}>
        <path d={SYMBOLS[how]} fill="currentColor" />
      </svg>
      {label && word}
    </span>
  )
}
