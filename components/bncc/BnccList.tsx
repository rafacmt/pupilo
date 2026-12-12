import type { BnccSkill } from '../../lib/bncc'
import styles from './BnccList.module.css'

/** BNCC skills as their code and official text. The text is the MEC's, in Portuguese, whatever the interface language. */
export function BnccList({ skills }: { skills: BnccSkill[] }) {
  return (
    <ul className={styles.list}>
      {skills.map((s) => (
        <li key={s.code}>
          <strong className={styles.code}>{s.code}</strong> <span lang="pt-BR">{s.text}</span>
        </li>
      ))}
    </ul>
  )
}
