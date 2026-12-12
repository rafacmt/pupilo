import styles from './BnccList.module.css'

export function BnccList({ codes }: { codes: string[] }) {
  return (
    <ul className={styles.list}>
      {codes.map((code) => (
        <li key={code}>{code}</li>
      ))}
    </ul>
  )
}
