'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { PupilRecord } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { exportPupil, fileName } from '../../lib/transfer'
import styles from './PupilMenu.module.css'

/**
 * The "…" menu in a pupil's header, for what is done once in a while: the pupil's voice, the source search, rename,
 * export, print the study sheet, the teacher's sheet, delete. Renaming and deleting open a dialog; deleting says it cannot be undone and returns to the
 * shelf. The menu closes on Escape, on a click outside and after a choice.
 */
export function PupilMenu({
  pupil,
  printSheet,
  voice,
  findSource,
}: {
  pupil: PupilRecord
  printSheet: () => void
  /** The pupil's voice, where the browser speaks: muted or not, and the switch. */
  voice?: { muted: boolean; toggle: () => void }
  /** Opens the source search, where it is on. */
  findSource?: () => void
}) {
  const [, update] = usePupils()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(pupil.name)
  const box = useRef<HTMLDivElement>(null)
  const renaming = useRef<HTMLDialogElement>(null)
  const removing = useRef<HTMLDialogElement>(null)
  const next = name.trim()

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => box.current?.contains(event.target as Node) || setOpen(false)
    const esc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      box.current?.querySelector('button')?.focus()
    }
    addEventListener('pointerdown', outside)
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('pointerdown', outside)
      removeEventListener('keydown', esc)
    }
  }, [open])

  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exportPupil(pupil)], { type: 'application/json' }))
    link.download = fileName(pupil)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const choose = (act: () => void) => () => {
    setOpen(false)
    act()
  }

  return (
    <div className={styles.box} ref={box}>
      <button type="button" className="round" aria-label="Mais ações" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 12h.01M12 12h.01M18 12h.01" />
        </svg>
      </button>
      {open && (
        <div className={styles.menu} role="menu" aria-label={`Ações de ${pupil.name}`}>
          {voice && (
            <button type="button" role="menuitemcheckbox" aria-checked={!voice.muted} onClick={choose(voice.toggle)}>
              {voice.muted ? `Ouvir a voz de ${pupil.name}` : `Silenciar ${pupil.name}`}
            </button>
          )}
          {findSource && (
            <button type="button" role="menuitem" onClick={choose(findSource)}>
              Buscar fontes
            </button>
          )}
          {(voice || findSource) && <hr />}
          <button
            type="button"
            role="menuitem"
            onClick={choose(() => {
              setName(pupil.name)
              renaming.current?.showModal()
            })}
          >
            Renomear
          </button>
          <button type="button" role="menuitem" onClick={choose(download)}>
            Exportar
          </button>
          <button type="button" role="menuitem" onClick={choose(printSheet)}>
            Imprimir folha de estudo
          </button>
          <Link role="menuitem" href={`/pupils/${pupil.id}/sheet`} onClick={() => setOpen(false)}>
            Folha para o professor
          </Link>
          <hr />
          <button type="button" role="menuitem" data-danger onClick={choose(() => removing.current?.showModal())}>
            Apagar
          </button>
        </div>
      )}
      <dialog ref={renaming} className={styles.dialog} aria-labelledby="rename-title">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!next) return
            update((all) => all.map((p) => (p.id === pupil.id ? { ...p, name: next } : p)))
            renaming.current?.close()
          }}
        >
          <h2 id="rename-title">Renomear</h2>
          <p className="muted small">Até 16 caracteres. O caderno, as provas e as conquistas continuam os mesmos.</p>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} aria-label="Novo nome" />
          <div className={styles.actions}>
            <button type="button" className="quiet" onClick={() => renaming.current?.close()}>
              Cancelar
            </button>
            <button type="submit" className="primary" disabled={!next || next === pupil.name}>
              Salvar
            </button>
          </div>
        </form>
      </dialog>
      <dialog ref={removing} className={styles.dialog} aria-labelledby="remove-title">
        <h2 id="remove-title">Apagar {pupil.name}?</h2>
        <p className="muted">
          O caderno, a conversa, as provas e o diploma de {pupil.name} somem deste navegador. As conquistas que vieram só de {pupil.name} também saem, e o seu
          título pode mudar. Não tem volta.
        </p>
        <div className={styles.actions}>
          <button type="button" className="quiet" onClick={() => removing.current?.close()}>
            Cancelar
          </button>
          <button
            type="button"
            className={styles.danger}
            onClick={() => {
              router.push('/')
              update((all) => all.filter((p) => p.id !== pupil.id))
            }}
          >
            Apagar {pupil.name}
          </button>
        </div>
      </dialog>
    </div>
  )
}
