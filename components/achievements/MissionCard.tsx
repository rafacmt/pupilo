import { Button } from '../ui/Button'
import styles from './MissionCard.module.css'

/** The next step for a pupil: a small label, one line and one action. */
export function MissionCard({ label, line, action }: { label: string; line: string; action: { label: string; onSelect: () => void } }) {
  return (
    <div className={styles.card}>
      <p className={styles.text}>
        <span>{label}</span>
        <b>{line}</b>
      </p>
      <Button variant="quiet" onClick={action.onSelect}>
        {action.label}
      </Button>
    </div>
  )
}
