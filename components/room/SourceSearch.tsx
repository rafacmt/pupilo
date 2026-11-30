'use client'

import { useEffect, useState } from 'react'
import { post } from '../../lib/api'
import type { PupilRecord } from '../../lib/pupils'
import { SITES, type Source } from '../../lib/sources'
import { useDialog } from '../dialog/useDialog'
import { StepTrail } from '../exam/StepTrail'
import { Icon } from '../icon/Icon'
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
}: {
  pupil: PupilRecord
  query?: string
  save: (sources: Source[]) => void
  close: () => void
}) {
  const { dismiss, props } = useDialog(close)
  const [query, setQuery] = useState(start ?? pupil.topic)
  const [found, setFound] = useState<Source[] | 'searching' | 'failed' | null>(null)
  const saved = pupil.sources ?? []

  async function search(event: { preventDefault: () => void }) {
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
    <dialog {...props} className={styles.dialog} aria-labelledby="search-title">
      <div className={styles.sheet}>
        <header>
          <div>
            <h2 id="search-title">Buscar Fontes</h2>
            <p className="muted small">As fontes ficam no caderno para você ler.</p>
          </div>
          <button type="button" className="close" aria-label="Fechar" onClick={dismiss}>
            <Icon name="close" />
          </button>
        </header>
        <form className={styles.query} onSubmit={search}>
          <input
            type="search"
            enterKeyHint="search"
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={120}
            aria-label="O que buscar"
          />
          <button type="submit" className="primary" disabled={found === 'searching'} aria-busy={found === 'searching'}>
            Buscar
          </button>
        </form>
        <div className={styles.results} aria-live="polite">
          {found === 'searching' && <StepTrail steps={[{ label: 'Buscando em', aside: <Scanning />, state: 'active' }]} />}
          {Array.isArray(found) && (
            <StepTrail
              steps={[
                { label: found.length ? `Achou ${found.length === 1 ? '1 fonte' : `${found.length} fontes`}` : 'Não achou nenhuma fonte', state: 'done' },
              ]}
            />
          )}
          {found === 'failed' && (
            <div className="notice appear">
              <p>A busca não deu certo agora.</p>
              <button type="button" className="danger" onClick={search}>
                Tentar de Novo
              </button>
            </div>
          )}
          {Array.isArray(found) &&
            found.map((s) => {
              const kept = saved.some((k) => k.url === s.url)
              return (
                <article key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.title}
                  </a>
                  <p className="muted small">{s.snippet}</p>
                  <small className="muted">{new URL(s.url).hostname}</small>
                  <button type="button" className="quiet" disabled={kept} onClick={() => save([...saved, s])}>
                    {kept ? 'No Caderno' : 'Guardar no Caderno'}
                  </button>
                </article>
              )
            })}
        </div>
      </div>
    </dialog>
  )
}

const NAMES = Object.values(SITES)

/** The allowed sites, one name at a time while the search runs. A screen reader hears the whole list once. */
function Scanning() {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % NAMES.length), 800)
    return () => clearInterval(timer)
  }, [])
  return (
    <>
      <span key={index} className={styles.site} aria-hidden="true">
        {NAMES[index]}
      </span>
      <span className={styles.hidden}>{NAMES.join(', ')}</span>
    </>
  )
}
