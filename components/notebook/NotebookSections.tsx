'use client'

import type { ComponentProps, ReactNode } from 'react'
import { linesFor } from '../../lib/core/lines'
import type { Locale } from '../../lib/core/locale'
import { glossary } from '../../lib/glossary'
import { knowledgeMap } from '../../lib/map'
import type { PupilRecord } from '../../lib/pupils'
import { ExamsPage } from '../exams/ExamsPage'
import { FactMap } from '../map/FactMap'
import styles from './NotebookSections.module.css'

export type NotebookSection = {
  key: 'facts' | 'words' | 'exams' | 'map'
  label: string
  /** A section colour token, for the square before the label. */
  mark?: string
  count?: number
  body: () => ReactNode
}

const TEXT = {
  pt: {
    facts: 'Fatos',
    seen: 'Ver na conversa',
    noFacts: 'Ainda em branco. Cada frase que você ensinar entra aqui, com um número.',
    guesses: 'Palpites',
    noGuesses: (name: string) => `Nenhum ainda. Eles aparecem quando ${name} tira uma conclusão dos seus fatos e você confirma.`,
    guess: (text: string) => `Acho que ${text}.`,
    sources: 'Fontes',
    noSources: 'Nenhuma. As fontes que você guardar numa busca aparecem aqui.',
    exams: 'Provas',
    diploma: 'Diploma',
    map: 'Mapa',
    words: 'Vocabulário',
    noWords: 'Nenhuma ainda. Cada palavra dos seus fatos entra aqui.',
    inFacts: (ns: number[]) => `${ns.length > 1 ? 'fatos' : 'fato'} ${ns.join(', ')}`,
    mapLine: 'Dois fatos se ligam quando usam uma mesma palavra que você ensinou.',
  },
  en: {
    facts: 'Facts',
    seen: 'See it in the conversation',
    noFacts: 'Still blank. Each sentence you teach goes here, with a number.',
    guesses: 'Guesses',
    noGuesses: (name: string) => `None yet. They show up when ${name} draws a conclusion from your facts and you confirm it.`,
    guess: (text: string) => `I think ${text}.`,
    sources: 'Sources',
    noSources: 'None. The sources you save from a search show up here.',
    exams: 'Exams',
    diploma: 'Diploma',
    map: 'Map',
    words: 'Vocabulary',
    noWords: 'None yet. Each word of your facts goes here.',
    inFacts: (ns: number[]) => `${ns.length > 1 ? 'facts' : 'fact'} ${ns.join(', ')}`,
    mapLine: 'Two facts are linked when they use the same word you taught.',
  },
}

/** A numbered list with no rules: the number small and muted in its own column, 12px between items. */
function Lines({ items, fresh = [] }: { items: { n: number; text: ReactNode; note?: ReactNode }[]; fresh?: number[] }) {
  return (
    <ol className={styles.lines}>
      {items.map((item) => (
        <li key={item.n} id={`fact-${item.n}`} data-fresh={fresh.includes(item.n) || undefined}>
          <span>{item.n}</span>
          <p>
            {item.text}
            {item.note && (
              <>
                {' '}
                <small>{item.note}</small>
              </>
            )}
          </p>
        </li>
      ))}
    </ol>
  )
}

/** A part of a section under its own small heading, with what will appear there while it is empty. */
function Part({ title, empty, children, print = true, part }: { title: string; empty: string | null; children: ReactNode; print?: boolean; part?: string }) {
  return (
    <div className={styles.part} data-part={part} data-noprint={!print || undefined}>
      <h4>{title}</h4>
      {empty ? <p className="muted small">{empty}</p> : children}
    </div>
  )
}

/**
 * The four tabs of a pupil's notebook panel, beside the lesson: "Fatos", the facts the user taught with its guesses
 * and the saved sources under them; "Vocabulário", each word those facts use and where; "Provas", every round and open doubt, then the diploma; and "Mapa". `openDoubt`
 * makes each open doubt a button, and `seeLesson` turns each fact a lesson noted into a button to the message that
 * taught it. Facts carry no origin mark here; Progresso counts how they came. The text is in `locale`.
 */
export function notebookSections(
  pupil: PupilRecord,
  {
    fresh = [],
    opened,
    openDoubt,
    seeLesson,
    diploma,
    mapSelection,
  }: {
    mapSelection: Pick<ComponentProps<typeof FactMap>, 'selected' | 'select'>
    diploma: ReactNode
    fresh?: number[]
    opened: () => void
    openDoubt?: (question: string) => void
    seeLesson?: (n: number) => (() => void) | undefined
  },
  locale: Locale = 'pt',
): NotebookSection[] {
  const t = TEXT[locale]
  const facts = pupil.notebook.filter((f) => !f.from)
  const guesses = pupil.notebook.filter((f) => f.from)
  const sources = pupil.sources ?? []
  const vocabulary = glossary(pupil.notebook, locale)
  return [
    {
      key: 'facts',
      label: t.facts,
      mark: 'var(--section-facts)',
      count: facts.length,
      body: () => (
        <>
          {facts.length ? (
            <Lines
              items={facts.map((f) => {
                const go = seeLesson?.(f.n)
                const text = go ? (
                  <button key={f.n} type="button" className={styles.seen} title={t.seen} onClick={go}>
                    {f.text}
                  </button>
                ) : (
                  f.text
                )
                return { n: f.n, text }
              })}
              fresh={fresh}
            />
          ) : (
            <p className="muted">{t.noFacts}</p>
          )}
          <Part title={t.guesses} empty={guesses.length ? null : t.noGuesses(pupil.name)} print={false}>
            <Lines items={guesses.map((g) => ({ n: g.n, text: t.guess(g.text), note: linesFor(locale).because(g.from ?? []) }))} />
          </Part>
          <Part title={t.sources} empty={sources.length ? null : t.noSources}>
            <ul className={styles.list}>
              {sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" onClick={opened}>
                    {s.title}
                  </a>
                  <small className="muted">{new URL(s.url).hostname}</small>
                </li>
              ))}
            </ul>
          </Part>
        </>
      ),
    },
    {
      key: 'words',
      label: t.words,
      mark: 'var(--section-words)',
      count: vocabulary.length,
      body: () =>
        vocabulary.length ? (
          <ul className={styles.words}>
            {vocabulary.map((e) => (
              <li key={e.word}>
                <span>{e.word}</span>
                <small>{t.inFacts(e.facts)}</small>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.noWords}</p>
        ),
    },
    {
      key: 'exams',
      label: t.exams,
      mark: 'var(--section-exam)',
      count: pupil.doubts.length,
      body: () => (
        <>
          <ExamsPage id={pupil.id} openDoubt={openDoubt} />
          <Part title={t.diploma} empty={null} print={false} part="diploma">
            {diploma}
          </Part>
        </>
      ),
    },
    {
      key: 'map',
      label: t.map,
      mark: 'var(--section-map)',
      body: () => (
        <>
          <p className="muted small">{t.mapLine}</p>
          <FactMap map={knowledgeMap(pupil.notebook, pupil.doubts)} fresh={fresh} {...mapSelection} />
        </>
      ),
    },
  ]
}
