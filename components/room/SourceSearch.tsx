'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import { useText } from '../../lib/i18n'
import type { PupilRecord } from '../../lib/pupils'
import type { Source } from '../../lib/sources'
import { StepTrail } from '../exam/StepTrail'
import styles from './SourceSearch.module.css'

const TEXT = {
  pt: {
    title: 'Buscar fontes',
    line: (name: string) => `As fontes ficam no caderno para você ler. ${name} só aprende o que você explicar com as suas palavras.`,
    close: 'Fechar',
    query: 'O que buscar',
    search: 'Buscar',
    searching: 'Buscando fontes',
    found: (n: number) => (n ? `Achou ${n === 1 ? '1 fonte' : `${n} fontes`}` : 'Nenhuma fonte desses sites fala disso. Tente outras palavras.'),
    failed: 'A busca não deu certo agora. Tente de novo.',
    kept: 'No caderno',
    keep: 'Guardar no caderno',
  },
  en: {
    title: 'Find sources',
    line: (name: string) => `Sources stay in the notebook for you to read. ${name} only learns what you explain in your own words.`,
    close: 'Close',
    query: 'What to search for',
    search: 'Search',
    searching: 'Searching for sources',
    found: (n: number) => (n ? `Found ${n === 1 ? '1 source' : `${n} sources`}` : 'None of these sites seems to be about this. Try other words.'),
    failed: "The search didn't work right now. Try again.",
    kept: 'In the notebook',
    keep: 'Save to the notebook',
  },
}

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
  const t = useText(TEXT)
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
      setFound((await post<{ sources: Source[] }>('search', { query: query.trim(), topic: pupil.topic })).sources)
    } catch {
      setFound('failed')
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="search-title" onClose={close}>
      <div className={styles.sheet}>
        <header>
          <div>
            <h2 id="search-title">{t.title}</h2>
            <p className="muted small">{t.line(pupil.name)}</p>
          </div>
          <button type="button" className="close" aria-label={t.close} onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <form className={styles.query} onSubmit={search}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={120} aria-label={t.query} />
          <button type="submit" className="primary" disabled={found === 'searching'}>
            {t.search}
          </button>
        </form>
        <div className={styles.results} aria-live="polite">
          {found === 'searching' && <StepTrail steps={[{ label: t.searching, state: 'active' }]} />}
          {Array.isArray(found) && <StepTrail steps={[{ label: t.found(found.length), state: 'done' }]} />}
          {found === 'failed' && <p className={styles.failed}>{t.failed}</p>}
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
                    {kept ? t.kept : t.keep}
                  </button>
                </article>
              )
            })}
        </div>
      </div>
    </dialog>
  )
}
