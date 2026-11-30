import Link from 'next/link'
import { PupilBook } from '../components/stationery/Stationery'
import styles from './notice.module.css'

export const metadata = { title: 'Página não encontrada · Pupilo' }

export default function NotFound() {
  return (
    <main className={styles.notice}>
      <PupilBook className={styles.pupil} />
      <h1>Esta página não existe</h1>
      <p>O endereço não leva a nada no Pupilo. Os seus pupilos continuam na prateleira.</p>
      <Link className="primary" href="/">
        Ir para a prateleira
      </Link>
    </main>
  )
}
