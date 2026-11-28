import type { ReactNode } from 'react'
import styles from './ExaminerLine.module.css'
import { ExaminerName, type ExaminerTone } from './ExaminerName'

/** A short line an examiner says in the conversation, outside an exam. */
export function ExaminerLine({ examiner, tone, children }: { examiner: string; tone: ExaminerTone; children: ReactNode }) {
  return (
    <p className={styles.line}>
      <ExaminerName name={examiner} tone={tone} />
      <span>{children}</span>
    </p>
  )
}
