'use client'

import { examinerName } from '../../lib/core/examiners'
import { useLocale } from '../../lib/i18n'
import styles from './ExaminerName.module.css'

/** Position of an examiner in `EXAMINERS`, starting at 1. It picks the dot's colour. */
export type ExaminerTone = 1 | 2 | 3

/** An examiner's name with its dot. The name carries the meaning; the dot only helps tell three people apart. */
export function ExaminerName({ name, tone, suffix }: { name: string; tone: ExaminerTone; suffix?: string }) {
  const locale = useLocale()
  return (
    <span className={styles.name} data-tone={tone}>
      <span>
        {examinerName(name, locale)}
        {suffix && <span data-suffix> {suffix}</span>}
      </span>
    </span>
  )
}
