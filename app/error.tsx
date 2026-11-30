'use client'

import { PupilBook } from '../components/stationery/Stationery'
import styles from './notice.module.css'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className={styles.notice}>
      <PupilBook className={styles.pupil} />
      <h1>Algo deu errado</h1>
      <p>A página não carregou. Os seus pupilos continuam guardados neste navegador.</p>
      <button type="button" className="primary" onClick={reset}>
        Tentar de novo
      </button>
    </main>
  )
}
