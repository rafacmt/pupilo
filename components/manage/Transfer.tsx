'use client'

import { type ChangeEvent, type ReactNode, useRef, useState } from 'react'
import { useText } from '../../lib/i18n'
import { usePupils } from '../../lib/storage'
import { exportPupil, fileName, readPupilFile } from '../../lib/transfer'
import { Icon } from '../icons'
import { PupilStill } from '../pupil/Still'
import { List, ListRow } from '../shell/ListRow'
import styles from './ManagePage.module.css'

const TEXT = {
  pt: {
    tooLarge: 'O arquivo passa do limite de 16 MiB para importação.',
    unreadable: 'Não deu para ler o arquivo. Selecione-o novamente.',
    storageFailed: 'Não deu para guardar o pupilo neste navegador.',
    notPupil: 'Esse arquivo não é um pupilo exportado do Pupilo.',
    arrived: (name: string) => `${name} chegou à prateleira.`,
    full: 'Não coube neste navegador. Apague um pupilo e tente de novo.',
    list: 'Pupilos',
    exportOne: (name: string) => `Exportar ${name}`,
    export: 'Exportar',
    import: 'Importar',
  },
  en: {
    tooLarge: 'This file exceeds the 16 MiB import limit.',
    unreadable: 'The file could not be read. Select it again.',
    storageFailed: 'The pupil could not be saved in this browser.',
    notPupil: "This file isn't a pupil exported from Pupilo.",
    arrived: (name: string) => `${name} is on the shelf.`,
    full: "It didn't fit in this browser. Delete a pupil and try again.",
    list: 'Pupils',
    exportOne: (name: string) => `Export ${name}`,
    export: 'Export',
    import: 'Import',
  },
}

/** Exports one pupil as a file, and imports such a file as a new pupil. Neither reaches the server. `children` sit beside the import button. */
export function Transfer({ children }: { children?: ReactNode }) {
  const [pupils, update] = usePupils()
  const picker = useRef<HTMLInputElement>(null)
  const [said, setSaid] = useState<string | null>(null)
  const t = useText(TEXT)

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
    const pupil = await readPupilFile(chosen, crypto.randomUUID())
    if (typeof pupil === 'string') return setSaid(t[pupil])
    try {
      update((all) => [...all, pupil])
      setSaid(t.arrived(pupil.name))
    } catch (error) {
      setSaid(error instanceof DOMException && error.name === 'QuotaExceededError' ? t.full : t.storageFailed)
    }
  }

  return (
    <div className={styles.transfer}>
      <h3 className={styles.heading}>{t.list}</h3>
      <List label={t.list} divided>
        {pupils?.map((p) => (
          <ListRow
            key={p.id}
            leading={
              <span className={styles.cover} data-pupil={p.color} aria-hidden="true">
                <PupilStill pupil={p} />
              </span>
            }
            title={p.name}
            line={p.topic}
            trailing={
              <button type="button" className="quiet" onClick={() => download(p.id)} aria-label={t.exportOne(p.name)}>
                {t.export}
              </button>
            }
          />
        ))}
      </List>
      <div className={styles.actions}>
        <button type="button" className={`quiet ${styles.action}`} onClick={() => picker.current?.click()}>
          <Icon name="import" />
          {t.import}
        </button>
        <input ref={picker} type="file" accept="application/json,.json" hidden onChange={read} />
        {children}
      </div>
      {said && (
        <p className="small" role="status">
          {said}
        </p>
      )}
    </div>
  )
}
