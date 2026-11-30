'use client'

import type { ReactNode } from 'react'
import { because } from '../../lib/core/lines'
import { knowledgeMap } from '../../lib/map'
import type { PupilRecord } from '../../lib/pupils'
import { DiplomaPage } from '../diploma/DiplomaPage'
import { ExamsPage } from '../exams/ExamsPage'
import { FactMap } from '../map/FactMap'
import styles from './NotebookSections.module.css'

export type NotebookSection = {
  key: 'facts' | 'exams' | 'map'
  label: string
  /** A section colour token, for the square before the label. */
  mark?: string
  count?: number
  body: ReactNode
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
function Part({ title, empty, children, print = true }: { title: string; empty: string | null; children: ReactNode; print?: boolean }) {
  return (
    <div className={styles.part} data-part={title === 'Diploma' ? 'diploma' : undefined} data-noprint={!print || undefined}>
      <h4>{title}</h4>
      {empty ? <p className="muted small">{empty}</p> : children}
    </div>
  )
}

/**
 * The three tabs of a pupil's notebook panel, beside the lesson: "Fatos", the facts the user taught with its guesses
 * and the saved sources under them; "Provas", every round and open doubt, then the diploma; and "Mapa". `openDoubt`
 * makes each open doubt a button, and `seeLesson` turns each fact a lesson noted into a button to the message that
 * taught it. Facts carry no origin mark here; Progresso counts how they came.
 */
export function notebookSections(
  pupil: PupilRecord,
  {
    fresh = [],
    opened,
    openDoubt,
    seeLesson,
  }: { fresh?: number[]; opened: () => void; openDoubt?: (question: string) => void; seeLesson?: (n: number) => (() => void) | undefined },
): NotebookSection[] {
  const facts = pupil.notebook.filter((f) => !f.from)
  const guesses = pupil.notebook.filter((f) => f.from)
  const sources = pupil.sources ?? []
  return [
    {
      key: 'facts',
      label: 'Fatos',
      mark: 'var(--section-facts)',
      count: facts.length,
      body: (
        <>
          {facts.length ? (
            <Lines
              items={facts.map((f) => {
                const go = seeLesson?.(f.n)
                const text = go ? (
                  <button key={f.n} type="button" className={styles.seen} title="Ver na conversa" onClick={go}>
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
            <p className="muted">Ainda em branco. Cada frase que você ensinar entra aqui, com um número.</p>
          )}
          <Part
            title="Palpites"
            empty={guesses.length ? null : `Nenhum ainda. Eles aparecem quando ${pupil.name} tira uma conclusão dos seus fatos e você confirma.`}
            print={false}
          >
            <Lines items={guesses.map((g) => ({ n: g.n, text: `Acho que ${g.text}.`, note: because(g.from ?? []) }))} />
          </Part>
          <Part title="Fontes" empty={sources.length ? null : 'Nenhuma. As fontes que você guardar numa busca aparecem aqui.'}>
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
      key: 'exams',
      label: 'Provas',
      mark: 'var(--section-exam)',
      count: pupil.doubts.length,
      body: (
        <>
          <ExamsPage id={pupil.id} openDoubt={openDoubt} />
          <Part title="Diploma" empty={null} print={false}>
            <DiplomaPage id={pupil.id} />
          </Part>
        </>
      ),
    },
    {
      key: 'map',
      label: 'Mapa',
      body: (
        <>
          <p className="muted small">Dois fatos se ligam quando usam uma mesma palavra que você ensinou.</p>
          <FactMap map={knowledgeMap(pupil.notebook, pupil.doubts)} fresh={fresh} />
        </>
      ),
    },
  ]
}
