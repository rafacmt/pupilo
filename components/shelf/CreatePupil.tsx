'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { COLORS, newPupil, type PupilColor, type PupilRecord, TOPICS } from '../../lib/pupils'
import { coverColor } from '../pupil/color'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import styles from './CreatePupil.module.css'

const BLANK = { facts: 0, guesses: 0, doubts: 0, exam: null }

/** The modal that names a new pupil, gives it a topic and a cover colour. It starts with a blank notebook. */
export function CreatePupil({ close, create }: { close: () => void; create: (pupil: PupilRecord) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pupil = useRef<PupilHandle>(null)
  const [name, setName] = useState('')
  const [topic, setTopic] = useState('')
  const [color, setColor] = useState<PupilColor>(COLORS[0].name)
  const [cover, setCover] = useState('')

  useEffect(() => dialog.current?.showModal(), [])
  useEffect(() => setCover(coverColor(color)), [color])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && topic.trim()) create(newPupil(crypto.randomUUID(), name.trim(), topic.trim(), color))
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="create-title" onClose={close}>
      <form className={styles.sheet} onSubmit={submit}>
        <header>
          <div>
            <h2 id="create-title">Novo pupilo</h2>
            <p className="muted small">Ele nasce com o caderno em branco.</p>
          </div>
          <button type="button" className="close" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <div className={styles.preview}>{cover && <Pupil ref={pupil} color={cover} sections={BLANK} className={styles.view} />}</div>
        <label className={styles.field}>
          <span>Nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="off" placeholder="Fubá" />
        </label>
        <div className={styles.field}>
          <label htmlFor="topic">Em que ele vai ser especialista?</label>
          <input
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={80}
            autoComplete="off"
            placeholder="Um assunto que você quer dominar"
          />
          <div className={styles.chips}>
            {TOPICS.map((t) => (
              <button key={t} type="button" className={styles.chip} onClick={() => setTopic(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <fieldset className={styles.field}>
          <legend>Cor</legend>
          <div className={styles.swatches}>
            {COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                className={styles.swatch}
                style={{ background: `var(--pupil-${c.name})` }}
                aria-label={c.label}
                aria-pressed={color === c.name}
                onClick={() => {
                  setColor(c.name)
                  pupil.current?.play(['fact.added'])
                }}
              />
            ))}
          </div>
        </fieldset>
        <footer>
          <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
            Cancelar
          </button>
          <button type="submit" className="primary" disabled={!name.trim() || !topic.trim()}>
            Criar pupilo
          </button>
        </footer>
      </form>
    </dialog>
  )
}
