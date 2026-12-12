'use client'

import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { useText } from '../../lib/i18n'
import { eraseAll, usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import modal from '../room/PupilMenu.module.css'
import styles from './ManagePage.module.css'

const TEXT = {
  pt: {
    open: 'Apagar tudo',
    title: 'Apagar Tudo?',
    line: (n: number) =>
      `${n === 1 ? 'O pupilo' : `Os ${n} pupilos`}, as conversas, as provas e as conquistas deste navegador são apagados. As preferências voltam ao padrão. Não tem volta.`,
    cancel: 'Cancelar',
    erase: 'Apagar tudo',
  },
  en: {
    open: 'Erase everything',
    title: 'Erase Everything?',
    line: (n: number) =>
      `${n === 1 ? 'The pupil' : `The ${n} pupils`}, the conversations, the exams and the achievements in this browser are erased. The preferences go back to the defaults. It can't be undone.`,
    cancel: 'Cancel',
    erase: 'Erase everything',
  },
}

/** Erases every pupil and preference in this browser, after a modal that names how many pupils go. */
export function EraseAll() {
  const [pupils] = usePupils()
  const dialog = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const t = useText(TEXT)

  return (
    <div>
      <button type="button" className={`quiet ${styles.action} ${styles.destructive}`} onClick={() => dialog.current?.showModal()}>
        <Icon name="trash" />
        {t.open}
      </button>
      <dialog ref={dialog} className={modal.dialog} aria-labelledby="erase-all-title">
        <h2 id="erase-all-title">{t.title}</h2>
        <p className="muted">{t.line(pupils?.length ?? 0)}</p>
        <div className={modal.actions}>
          <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
            {t.cancel}
          </button>
          <button
            type="button"
            className={modal.danger}
            onClick={() => {
              router.push('/app')
              eraseAll()
            }}
          >
            {t.erase}
          </button>
        </div>
      </dialog>
    </div>
  )
}
