'use client'

import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { useLocale, useText } from '../../lib/i18n'
import { LEVELS, levelOf } from '../../lib/levels'
import { reducedMotion } from '../../lib/preferences'
import type { PupilRecord } from '../../lib/pupils'
import { Icon } from '../icons'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { IconButton } from '../ui/IconButton'
import styles from './ShelfSearch.module.css'

const TEXT = {
  pt: {
    search: 'Buscar pupilo',
    placeholder: 'Nome ou assunto',
    clear: 'Fechar busca',
    filters: 'Filtros',
    doubts: 'Com dúvidas',
    level: 'Nível',
    reset: 'Limpar filtros',
    archived: 'Arquivado',
  },
  en: {
    search: 'Search pupils',
    placeholder: 'Name or topic',
    clear: 'Close search',
    filters: 'Filters',
    doubts: 'With doubts',
    level: 'Level',
    reset: 'Clear filters',
    archived: 'Archived',
  },
}

export type ShelfFilters = { doubts: boolean; levels: number[] }

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Whether a pupil passes the shelf's search, on its name or topic without case or accents, and its filters. */
export function shown(pupil: PupilRecord, query: string, filters: ShelfFilters) {
  if (filters.doubts && (!pupil.doubts.length || pupil.archived)) return false
  if (filters.levels.length && !filters.levels.includes(levelOf(pupil))) return false
  const words = fold(query).split(/\s+/).filter(Boolean)
  const text = fold(`${pupil.name} ${pupil.topic}`)
  return words.every((word) => text.includes(word))
}

/** Closes a popup on a pointer press outside `box` or on Escape. */
function useDismiss(open: boolean, box: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) close()
    }
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('keydown', key)
    }
  }, [open, box, close])
}

/**
 * The shelf header's search and filters. The search is a button that opens into a field; as the user types, the shelf
 * keeps only the pupils that match and a list under the field suggests them, archived ones included, to open one. The
 * filters are a button with a panel of checkboxes: pupils with doubts, and the four levels.
 */
export function ShelfSearch({
  pupils,
  query,
  setQuery,
  filters,
  setFilters,
  open,
}: {
  pupils: PupilRecord[]
  query: string
  setQuery: (query: string) => void
  filters: ShelfFilters
  setFilters: (filters: ShelfFilters) => void
  open: (id: string) => void
}) {
  const t = useText(TEXT)
  const locale = useLocale()
  const id = useId()
  const searchBox = useRef<HTMLDivElement>(null)
  const filterBox = useRef<HTMLDivElement>(null)
  const [searching, setSearching] = useState(Boolean(query))
  const [closing, setClosing] = useState(false)
  const [suggesting, setSuggesting] = useState(false)
  const [active, setActive] = useState(0)
  const [filtering, setFiltering] = useState(false)
  const matches = query.trim() ? pupils.filter((p) => shown(p, query, filters)).slice(0, 6) : []
  const listed = suggesting && matches.length > 0
  const count = (filters.doubts ? 1 : 0) + filters.levels.length

  useDismiss(listed, searchBox, () => setSuggesting(false))
  useDismiss(filtering, filterBox, () => setFiltering(false))

  const shut = () => {
    setClosing(false)
    setSearching(false)
  }
  /** Clears the search and folds the field back into its button, at once with reduced motion. */
  const close = () => {
    setQuery('')
    setSuggesting(false)
    if (reducedMotion()) shut()
    else setClosing(true)
  }

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      if (listed) setSuggesting(false)
      else close()
      return
    }
    if (!matches.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setSuggesting(true)
      setActive((now) => (now + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)
    } else if (event.key === 'Enter' && listed) {
      event.preventDefault()
      open(matches[active].id)
    }
  }

  const toggleLevel = (level: number) =>
    setFilters({ ...filters, levels: filters.levels.includes(level) ? filters.levels.filter((l) => l !== level) : [...filters.levels, level] })

  return (
    <div className={styles.tools}>
      <div
        ref={searchBox}
        className={styles.search}
        data-open={searching || undefined}
        data-closing={closing || undefined}
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget) shut()
        }}
      >
        {searching ? (
          <>
            <Icon name="find" />
            <Field
              label={t.search}
              hideLabel
              autoFocus
              type="search"
              role="combobox"
              aria-expanded={listed}
              aria-controls={`${id}-list`}
              aria-autocomplete="list"
              aria-activedescendant={listed ? `${id}-${active}` : undefined}
              placeholder={t.placeholder}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setSuggesting(true)
                setActive(0)
              }}
              onFocus={() => setSuggesting(true)}
              onKeyDown={keys}
            />
            <IconButton className={styles.clear} label={t.clear} onClick={close}>
              <Icon name="close" />
            </IconButton>
            {listed && (
              <div id={`${id}-list`} role="listbox" aria-label={t.search} className={styles.list}>
                {matches.map((p, i) => (
                  // biome-ignore lint/a11y/useKeyWithClickEvents: the field's arrow keys and Enter choose an option
                  <div
                    key={p.id}
                    id={`${id}-${i}`}
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === active}
                    data-pupil={p.color}
                    onPointerEnter={() => setActive(i)}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => open(p.id)}
                  >
                    <i aria-hidden="true" />
                    <span>
                      <b>{p.name}</b>
                      <span className="muted">
                        {p.topic}
                        {p.archived ? ` · ${t.archived}` : ''}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <IconButton label={t.search} onClick={() => setSearching(true)}>
            <Icon name="find" />
          </IconButton>
        )}
      </div>
      <div ref={filterBox} className={styles.filters}>
        <IconButton
          label={t.filters}
          aria-expanded={filtering}
          aria-controls={`${id}-filters`}
          data-on={count > 0 || undefined}
          onClick={() => setFiltering((now) => !now)}
        >
          <Icon name="filter" />
          {count > 0 && <b className={styles.count}>{count}</b>}
        </IconButton>
        {filtering && (
          <fieldset id={`${id}-filters`} className={styles.panel}>
            <legend className="visually-hidden">{t.filters}</legend>
            <div className={styles.option}>
              <Field type="checkbox" label={t.doubts} checked={filters.doubts} onChange={() => setFilters({ ...filters, doubts: !filters.doubts })} />
            </div>
            <hr />
            <span className={styles.heading}>{t.level}</span>
            {LEVELS.map((level, i) => (
              <div className={styles.option} key={level.name}>
                <Field
                  type="checkbox"
                  label={locale === 'pt' ? level.name : level.en.name}
                  checked={filters.levels.includes(i + 1)}
                  onChange={() => toggleLevel(i + 1)}
                />
              </div>
            ))}
            {count > 0 && (
              <>
                <hr />
                <Button variant="ghost" className={styles.reset} onClick={() => setFilters({ doubts: false, levels: [] })}>
                  {t.reset}
                </Button>
              </>
            )}
          </fieldset>
        )}
      </div>
    </div>
  )
}
