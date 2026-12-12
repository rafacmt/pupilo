'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { useText } from '../../lib/i18n'
import { eraseAll, usePupils } from '../../lib/storage'
import { Button } from '../ui/Button'
import styles from './ManagePage.module.css'

const TEXT = {
  pt: {
    open: 'Apagar tudo deste navegador',
    ask: (n: number) => `Apagar ${n === 1 ? '1 pupilo' : `${n} pupilos`}, as conversas, as provas e as conquistas deste navegador?`,
    after: 'As preferências também voltam ao padrão. Não tem volta.',
    cancel: 'Cancelar',
    erase: 'Apagar tudo',
  },
  en: {
    open: 'Erase everything in this browser',
    ask: (n: number) => `Erase ${n === 1 ? '1 pupil' : `${n} pupils`}, the conversations, the exams and the achievements in this browser?`,
    after: "The preferences also go back to the defaults. It can't be undone.",
    cancel: 'Cancel',
    erase: 'Erase everything',
  },
}

/** Erases every pupil and preference in this browser, after a confirmation that names how many pupils go. */
export function EraseAll() {
  const [pupils] = usePupils()
  const [asking, setAsking] = useState(false)
  const router = useRouter()
  const t = useText(TEXT)
  const n = pupils?.length ?? 0
  const question = useId()
  const opener = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const back = useRef(false)

  useEffect(() => {
    if (asking) cancel.current?.focus()
    else if (back.current) {
      back.current = false
      opener.current?.focus()
    }
  }, [asking])

  if (!asking)
    return (
      <div>
        <Button ref={opener} variant="quiet" onClick={() => setAsking(true)}>
          {t.open}
        </Button>
      </div>
    )

  return (
    <div className={styles.confirm}>
      <p id={question}>
        <b>{t.ask(n)}</b> {t.after}
      </p>
      <Button
        ref={cancel}
        variant="quiet"
        aria-describedby={question}
        onClick={() => {
          back.current = true
          setAsking(false)
        }}
      >
        {t.cancel}
      </Button>
      <button
        type="button"
        className={styles.danger}
        aria-describedby={question}
        onClick={() => {
          router.push('/app')
          eraseAll()
        }}
      >
        {t.erase}
      </button>
    </div>
  )
}
