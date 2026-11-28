import styles from './ExaminerName.module.css'

/** Position of an examiner in `EXAMINERS`, starting at 1. It picks the dot's colour. */
export type ExaminerTone = 1 | 2 | 3

/** An examiner's name with its dot. The name carries the meaning; the dot only helps tell three people apart. */
export function ExaminerName({ name, tone, suffix }: { name: string; tone: ExaminerTone; suffix?: string }) {
  return (
    <span className={styles.name} data-tone={tone}>
      <span>
        {name}
        {suffix && <span data-suffix> {suffix}</span>}
      </span>
    </span>
  )
}
