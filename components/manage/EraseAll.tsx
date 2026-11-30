'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { eraseAll, usePupils } from '../../lib/storage'
import styles from './ManagePage.module.css'

/** Erases every pupil and preference in this browser, after a confirmation that names how many pupils go. */
export function EraseAll() {
  const [pupils] = usePupils()
  const [asking, setAsking] = useState(false)
  const router = useRouter()
  const n = pupils?.length ?? 0

  if (!asking)
    return (
      <div>
        <button type="button" className="quiet" onClick={() => setAsking(true)}>
          Apagar tudo deste navegador
        </button>
      </div>
    )

  return (
    <div className={styles.confirm} role="alert">
      <p>
        <b>Apagar {n === 1 ? '1 pupilo' : `${n} pupilos`}, as conversas, as provas e as conquistas deste navegador?</b> As preferências também voltam ao padrão.
        Não tem volta.
      </p>
      <button type="button" className="quiet" onClick={() => setAsking(false)}>
        Cancelar
      </button>
      <button
        type="button"
        className={styles.danger}
        onClick={() => {
          router.push('/app')
          eraseAll()
        }}
      >
        Apagar tudo
      </button>
    </div>
  )
}
