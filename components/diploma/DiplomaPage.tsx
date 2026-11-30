'use client'

import { type ComponentProps, useRef, useState } from 'react'
import { progressOf, sealsOf, titleOf } from '../../lib/achievements'
import { LEVELS, levelOf } from '../../lib/levels'
import type { PupilRecord } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { Diploma } from '../achievements/Diploma'
import { LevelMark } from '../achievements/LevelMark'
import { useStill } from '../pupil/Still'
import { Empty } from '../shell/Card'
import styles from './DiplomaPage.module.css'

/** The diploma with the pupil's still in the chosen style, once the still is drawn. */
function PupilDiploma({ pupil, ...props }: Omit<ComponentProps<typeof Diploma>, 'cover'> & { pupil: PupilRecord }) {
  const cover = useStill(pupil, sealsOf(pupil))
  return cover ? <Diploma cover={cover} {...props} /> : null
}

/**
 * The diploma of a pupil at the top level, drawn in this browser. The name the user types is kept only while the
 * page is open: it is never stored and never sent, and printing or saving the image makes no request.
 */
export function DiplomaPage({ id }: { id: string }) {
  const [pupils] = usePupils()
  const [person, setPerson] = useState('')
  const sheet = useRef<HTMLCanvasElement>(null)
  const pupil = pupils?.find((p) => p.id === id)
  if (!pupil) return null
  const level = levelOf(pupil)

  if (level < 4)
    return (
      <Empty
        icon={<LevelMark level={level} label={LEVELS[level - 1].name} />}
        title="O diploma ainda não saiu"
        text="O diploma chega quando um pupilo responde as 6 perguntas de uma rodada."
      />
    )

  const seals = sealsOf(pupil)
  const labels = new Map(progressOf([pupil]).map((p) => [p.id, titleOf(p)]))
  const name = person.trim()

  function save() {
    sheet.current?.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `diploma-${pupil?.name ?? 'pupilo'}.png`
      link.click()
      URL.revokeObjectURL(url)
    })
  }

  return (
    <div className={styles.page}>
      <div className={styles.controls}>
        <label className={styles.field}>
          <span>Seu nome no diploma (opcional)</span>
          <input value={person} onChange={(e) => setPerson(e.target.value)} maxLength={40} autoComplete="off" />
          <span className="muted small">Aparece só nesta folha. Não fica guardado.</span>
        </label>
        <div className={styles.actions}>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const root = document.documentElement
              root.dataset.print = 'diploma'
              addEventListener('afterprint', () => delete root.dataset.print, { once: true })
              print()
            }}
          >
            Imprimir
          </button>
          <button type="button" className="quiet" onClick={save}>
            Salvar imagem
          </button>
        </div>
        <p className="muted small">O diploma é montado neste navegador. Nada é enviado.</p>
      </div>
      <div className={styles.sheet}>
        <PupilDiploma
          ref={sheet}
          pupil={pupil}
          title="Diploma"
          body={`${pupil.name} é Especialista em ${pupil.topic}.`}
          taught={name ? `Ensinado por ${name}.` : 'Ensinado por quem escreveu este caderno.'}
          fact="Respondeu as 6 perguntas de uma rodada dos especialistas, usando só o que estava no caderno."
          seals={seals.map((s) => ({ ...s, label: labels.get(s.id) ?? '' }))}
        />
      </div>
    </div>
  )
}
