'use client'

import { type ChangeEvent, useRef, useState } from 'react'
import { usePupils } from '../../lib/storage'
import { exportPupil, fileName, importPupil, MAX_BYTES } from '../../lib/transfer'
import { PupilAvatar } from '../pupil/Still'
import { List, ListRow } from '../shell/ListRow'
import styles from './ManagePage.module.css'

/** Exports one pupil as a file, and imports such a file as a new pupil. Neither reaches the server. */
export function Transfer() {
  const [pupils, update] = usePupils()
  const picker = useRef<HTMLInputElement>(null)
  const [said, setSaid] = useState<string | null>(null)

  function download(id: string) {
    const pupil = pupils?.find((p) => p.id === id)
    if (!pupil) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exportPupil(pupil)], { type: 'application/json' }))
    link.download = fileName(pupil)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0]
    event.target.value = ''
    if (!chosen) return
    const pupil = chosen.size <= MAX_BYTES ? importPupil(await chosen.text(), crypto.randomUUID()) : null
    if (!pupil) return setSaid('Esse arquivo não é um pupilo exportado do Pupilo.')
    try {
      update((all) => [...all, pupil])
      setSaid(`${pupil.name} chegou à prateleira.`)
    } catch {
      setSaid('Não coube neste navegador. Apague um pupilo e tente de novo.')
    }
  }

  return (
    <div className={styles.transfer}>
      <List label="Exportar um pupilo" divided>
        {pupils?.map((p) => (
          <ListRow
            key={p.id}
            leading={
              <span className={styles.cover} data-pupil={p.color} aria-hidden="true">
                <PupilAvatar pupil={p} />
              </span>
            }
            title={p.name}
            line={p.topic}
            trailing={
              <button type="button" className="quiet" onClick={() => download(p.id)} aria-label={`Exportar ${p.name}`}>
                Exportar
              </button>
            }
          />
        ))}
      </List>
      <div>
        <button type="button" className="quiet" onClick={() => picker.current?.click()}>
          Importar um pupilo
        </button>
        <input ref={picker} type="file" accept="application/json,.json" hidden onChange={read} />
      </div>
      {said && (
        <p className="small" role="status">
          {said}
        </p>
      )}
    </div>
  )
}
