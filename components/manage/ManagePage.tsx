'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { usePupils } from '../../lib/storage'
import { Card } from '../shell/Card'
import styles from './ManagePage.module.css'

/** Rename or delete one pupil. Deleting asks once, says it cannot be undone, and returns to the shelf. */
export function ManagePage({ id }: { id: string }) {
  const [pupils, update] = usePupils()
  const router = useRouter()
  const pupil = pupils?.find((p) => p.id === id)
  const [name, setName] = useState(pupil?.name ?? '')
  const [renamed, setRenamed] = useState('')
  const [removing, setRemoving] = useState(false)
  if (!pupil) return null
  const next = name.trim()

  return (
    <>
      <Card title="Nome" line="Até 16 caracteres. O caderno, as provas e as conquistas continuam os mesmos.">
        <form
          className={styles.row}
          onSubmit={(e) => {
            e.preventDefault()
            update((all) => all.map((p) => (p.id === id ? { ...p, name: next } : p)))
            setRenamed(next)
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} aria-label="Novo nome" />
          <button type="submit" className="quiet" disabled={!next || next === pupil.name}>
            Salvar
          </button>
        </form>
        <p className="muted small" role="status">
          {renamed && renamed === pupil.name ? `Agora se chama ${renamed}.` : ''}
        </p>
      </Card>
      <Card title="Apagar pupilo">
        {removing ? (
          <div className={styles.confirm} role="alert">
            <p>
              <b>Apagar {pupil.name}?</b> O caderno, a conversa, as provas e o diploma de {pupil.name} somem deste navegador. As conquistas que vieram só de{' '}
              {pupil.name} também saem, e o seu título pode mudar. Não tem volta.
            </p>
            <button type="button" className="quiet" onClick={() => setRemoving(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className={styles.danger}
              onClick={() => {
                router.push('/')
                update((all) => all.filter((p) => p.id !== id))
              }}
            >
              Apagar {pupil.name}
            </button>
          </div>
        ) : (
          <>
            <p className="muted">O caderno, a conversa e as provas somem deste navegador. Não tem volta.</p>
            <div>
              <button type="button" className="quiet" onClick={() => setRemoving(true)}>
                Apagar
              </button>
            </div>
          </>
        )}
      </Card>
    </>
  )
}
