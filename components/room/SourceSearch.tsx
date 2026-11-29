'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import type { PupilRecord } from '../../lib/pupils'
import type { Source } from '../../lib/sources'
import { StepTrail } from '../exam/StepTrail'
import styles from './SourceSearch.module.css'

/**
 * Looks up sources for the user to read. A saved source goes to the notebook's Sources section; it never
 * becomes a fact and the pupil never reads it. Only what the user explains in their own words is learned.
 */
export function SourceSearch({
  pupil,
  query: start,
  save,
  close,
  opened,
}: {
  pupil: PupilRecord
  query?: string
  save: (sources: Source[]) => void
  close: () => void
  opened: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState(start ?? pupil.topic)
  const [found, setFound] = useState<Source[] | 'searching' | 'failed' | null>(null)
  const saved = pupil.sources ?? []
  useEffect(() => dialog.current?.showModal(), [])

  async function search(event: FormEvent) {
    event.preventDefault()
    if (query.trim().length < 2) return
    setFound('searching')
    try {
      setFound((await post<{ sources: Source[] }>('search', { query: query.trim() })).sources)
    } catch {
      setFound('failed')
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="search-title" onClose={close}>
      <div className={styles.sheet}>
        <header>
          <div>
            <h2 id="search-title">Buscar fontes</h2>
            <p className="muted small">As fontes ficam no caderno para você ler. {pupil.name} só aprende o que você explicar com as suas palavras.</p>
          </div>
          <button type="button" className="close" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <form className={styles.query} onSubmit={search}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={120} aria-label="O que buscar" />
          <button type="submit" className="primary" disabled={found === 'searching'}>
            Buscar
          </button>
        </form>
        <div className={styles.results} aria-live="polite">
          {found === 'searching' && <StepTrail steps={[{ label: 'Buscando fontes nos sites da lista', state: 'active' }]} />}
          {Array.isArray(found) && (
            <StepTrail
              steps={[
                { label: found.length ? `Achou ${found.length === 1 ? '1 fonte' : `${found.length} fontes`}` : 'Não achou nenhuma fonte', state: 'done' },
              ]}
            />
          )}
          {found === 'failed' && <p className={styles.failed}>A busca não deu certo agora. Tente de novo.</p>}
          {Array.isArray(found) &&
            found.map((s) => {
              const kept = saved.some((k) => k.url === s.url)
              return (
                <article key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" onClick={opened}>
                    {s.title}
                  </a>
                  <p className="muted small">{s.snippet}</p>
                  <small className="muted">{new URL(s.url).hostname}</small>
                  <button type="button" className="quiet" disabled={kept} onClick={() => save([...saved, s])}>
                    {kept ? 'No caderno' : 'Guardar no caderno'}
                  </button>
                </article>
              )
            })}
        </div>
      </div>
    </dialog>
  )
}
