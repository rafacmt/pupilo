'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import { useLocale, useText } from '../../lib/i18n'
import type { PupilRecord } from '../../lib/pupils'
import { marked, type Source, siteName, siteNames } from '../../lib/sources'
import { Stationery } from '../stationery/Stationery'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Field } from '../ui/Field'
import { IconButton } from '../ui/IconButton'
import { Notice } from '../ui/Notice'
import styles from './SourceSearch.module.css'

const TEXT = {
  pt: {
    title: 'Buscar fontes',
    line: (name: string) => `As fontes ficam no caderno para você ler. ${name} só aprende o que você explicar com as suas palavras.`,
    close: 'Fechar',
    query: 'O que buscar',
    minimum: 'Digite pelo menos 2 caracteres.',
    search: 'Buscar',
    searching: (sites: string) => `Buscando em ${sites}`,
    found: (n: number) => (n === 1 ? '1 fonte' : `${n} fontes`),
    inNotebook: (n: number) => (n === 1 ? '1 no caderno' : `${n} no caderno`),
    none: 'Nenhuma fonte desses sites fala disso.',
    retry: 'Tente outras palavras, ou o nome do assunto.',
    failed: 'A busca não deu certo agora. Tente de novo.',
    kept: 'No caderno',
    keep: 'Guardar',
    keepLabel: (title: string) => `Guardar no caderno: ${title}`,
    and: ' e ',
  },
  en: {
    title: 'Find sources',
    line: (name: string) => `Sources stay in the notebook for you to read. ${name} only learns what you explain in your own words.`,
    close: 'Close',
    query: 'What to search for',
    minimum: 'Enter at least 2 characters.',
    search: 'Search',
    searching: (sites: string) => `Searching ${sites}`,
    found: (n: number) => (n === 1 ? '1 source' : `${n} sources`),
    inNotebook: (n: number) => `${n} in the notebook`,
    none: 'None of these sites seems to be about this.',
    retry: 'Try other words, or the name of the topic.',
    failed: "The search didn't work right now. Try again.",
    kept: 'In the notebook',
    keep: 'Save',
    keepLabel: (title: string) => `Save to the notebook: ${title}`,
    and: ' and ',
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
  const locale = useLocale()
  const sites = siteNames(locale)
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState(start ?? pupil.topic)
  const [found, setFound] = useState<Source[] | 'searching' | 'failed' | null>(null)
  const [asked, setAsked] = useState('')
  const term = query.trim()
  const canSearch = term.length >= 2 && found !== 'searching'
  const saved = pupil.sources ?? []
  useEffect(() => dialog.current?.showModal(), [])

  async function search(event: FormEvent) {
    event.preventDefault()
    if (!canSearch) return
    setFound('searching')
    setAsked(term)
    try {
      setFound((await post<{ sources: Source[] }>('search', { query: term, topic: pupil.topic })).sources)
    } catch {
      setFound('failed')
    }
  }

  return (
    <Dialog ref={dialog} className={styles.dialog} labelledBy="search-title" onClose={close}>
      <div className={styles.sheet}>
        <header>
          <div>
            <h2 id="search-title">{t.title}</h2>
            <p className="muted small">{t.line(pupil.name)}</p>
          </div>
          <IconButton shape="close" label={t.close} onClick={() => dialog.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </IconButton>
        </header>
        <form className={styles.query} onSubmit={search}>
          <Field label={t.query} hideLabel value={query} onChange={(e) => setQuery(e.target.value)} maxLength={120} aria-describedby="source-minimum" />
          <Button variant="primary" type="submit" disabled={!canSearch}>
            {t.search}
          </Button>
          <p className="muted small" id="source-minimum">
            {t.minimum}
          </p>
        </form>
        {found === 'failed' && <Notice className={styles.failed}>{t.failed}</Notice>}
        <div className={styles.results} aria-live="polite" aria-busy={found === 'searching'}>
          {found === 'searching' && (
            <>
              <div className={styles.state}>
                <Stationery name="cards" size={56} />
                <p className="muted small">{t.searching(`${sites.slice(0, -1).join(', ')}${t.and}${sites.at(-1)}`)}</p>
              </div>
              {[0, 1].map((i) => (
                <div key={i} className={`${styles.card} ${styles.bone}`} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              ))}
            </>
          )}
          {Array.isArray(found) && !found.length && (
            <div className={styles.state}>
              <Stationery name="cards" size={64} />
              <p className={styles.none}>{t.none}</p>
              <p className="muted small">{t.retry}</p>
              <p className={`muted small ${styles.sites}`}>{sites.join(' · ')}</p>
            </div>
          )}
          {Array.isArray(found) && found.length > 0 && (
            <>
              <p className={`small ${styles.count}`}>
                <strong>{t.found(found.length)}</strong>
                {found.some((s) => saved.some((k) => k.url === s.url)) && (
                  <span className="muted">{t.inNotebook(found.filter((s) => saved.some((k) => k.url === s.url)).length)}</span>
                )}
              </p>
              {found.map((s) => {
                const kept = saved.some((k) => k.url === s.url)
                const site = siteName(s.url)
                return (
                  <article key={s.url} className={styles.card}>
                    <Thumb image={s.image} initial={site[0]} />
                    <div className={styles.body}>
                      <div className={styles.top}>
                        <span className={`muted small ${styles.name}`}>{site}</span>
                        <button
                          type="button"
                          className={styles.save}
                          aria-pressed={kept}
                          aria-label={kept ? t.kept : t.keepLabel(s.title)}
                          onClick={() => save(kept ? saved.filter((k) => k.url !== s.url) : [...saved, s])}
                        >
                          <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d={kept ? 'M3.5 8.5l3 3 6-7' : 'M8 3.5v9M3.5 8h9'} />
                          </svg>
                          {kept ? t.kept : t.keep}
                        </button>
                      </div>
                      <a className={styles.title} href={s.url} target="_blank" rel="noopener noreferrer" onClick={opened}>
                        {s.title}
                      </a>
                      {s.snippet && (
                        <p className={styles.excerpt}>
                          {marked(s.snippet, asked, pupil.topic, locale).map((piece, i) =>
                            // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one fixed text, in order
                            piece.match ? <mark key={i}>{piece.text}</mark> : piece.text,
                          )}
                        </p>
                      )}
                    </div>
                  </article>
                )
              })}
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}

/** The page's own image, loaded lazily without telling the site where it was opened from; the site's initial while it loads or when it fails. */
function Thumb({ image, initial }: { image?: string; initial: string }) {
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  return (
    <div className={styles.thumb} aria-hidden="true">
      <span>{initial}</span>
      {image && state !== 'failed' && (
        // biome-ignore lint/performance/noImgElement: an image on another site, loaded straight from it with no referrer, not through the image optimiser
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          data-shown={state === 'shown' || undefined}
          onLoad={() => setState('shown')}
          onError={() => setState('failed')}
        />
      )}
    </div>
  )
}
