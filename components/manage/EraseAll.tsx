'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useText } from '../../lib/i18n'
import { eraseAll, usePupils } from '../../lib/storage'
import { supabase } from '../../lib/supabase'
import { Button } from '../ui/Button'
import styles from './ManagePage.module.css'

const TEXT = {
  pt: {
    open: 'Apagar tudo deste navegador',
    ask: (n: number) => `Apagar ${n === 1 ? '1 pupilo' : `${n} pupilos`}, as conversas, as provas e as conquistas deste navegador?`,
    after: 'As preferências também voltam ao padrão. Não tem volta.',
    cancel: 'Cancelar',
    erase: 'Apagar tudo',
    escola:
      'Se você entrou numa turma ou escola do Pupilo Escola, seus pupilos e provas de lá também saem do servidor. Turmas reais que você criou continuam para os alunos delas.',
    failed: 'Não deu para apagar os dados do Pupilo Escola no servidor. Nada foi apagado. Tente de novo.',
  },
  en: {
    open: 'Erase everything in this browser',
    ask: (n: number) => `Erase ${n === 1 ? '1 pupil' : `${n} pupils`}, the conversations, the exams and the achievements in this browser?`,
    after: "The preferences also go back to the defaults. It can't be undone.",
    cancel: 'Cancel',
    erase: 'Erase everything',
    escola:
      'If you joined a Pupilo Escola class or school, your pupils and exams there also leave the server. Real classes you created stay for their students.',
    failed: "Couldn't erase your Pupilo Escola data on the server. Nothing was erased. Try again.",
  },
}

/**
 * Erases every pupil and preference in this browser, after a confirmation that names how many pupils go, and first,
 * when this browser has a Pupilo Escola session, everything that account made on the server.
 */
export function EraseAll() {
  const [pupils] = usePupils()
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState(false)
  const router = useRouter()
  const t = useText(TEXT)
  const n = pupils?.length ?? 0

  if (!asking)
    return (
      <div>
        <Button variant="quiet" onClick={() => setAsking(true)}>
          {t.open}
        </Button>
      </div>
    )

  return (
    <div className={styles.confirm} role="alert">
      <p>
        <b>{t.ask(n)}</b> {t.after} {t.escola}
      </p>
      {failed && <p>{t.failed}</p>}
      <Button variant="quiet" onClick={() => setAsking(false)}>
        {t.cancel}
      </Button>
      <button
        type="button"
        className={styles.danger}
        onClick={async () => {
          const db = supabase()
          setFailed(false)
          try {
            if (db) {
              const { data, error } = await db.auth.getSession()
              if (error) return setFailed(true)
              if (data.session) {
                const { error } = await db.rpc('delete_my_data')
                if (error) return setFailed(true)
                await db.auth.signOut({ scope: 'local' })
              }
            }
          } catch {
            return setFailed(true)
          }
          router.push('/app')
          eraseAll()
        }}
      >
        {t.erase}
      </button>
    </div>
  )
}
