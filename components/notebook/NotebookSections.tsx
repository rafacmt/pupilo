'use client'

import type { ReactNode } from 'react'
import { because } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { knowledgeMap } from '../../lib/map'
import type { PupilRecord } from '../../lib/pupils'
import { DiplomaPage } from '../diploma/DiplomaPage'
import { ExamsPage } from '../exams/ExamsPage'
import { FactMap } from '../map/FactMap'
import { OriginMark } from '../voice/OriginMark'
import styles from './NotebookSections.module.css'

export type NotebookSection = {
  key: 'facts' | 'guesses' | 'exams' | 'diploma' | 'map' | 'sources'
  label: string
  /** A section colour token, for the square before the label. */
  mark?: string
  count?: number
  line: string
  /** What the section says while it has nothing in it, or `null` when it has something. */
  empty: string | null
  body: ReactNode
}

function Lines({ items, fresh = [] }: { items: { n: number; text: ReactNode; note?: ReactNode; mark?: ReactNode }[]; fresh?: number[] }) {
  return (
    <ol className={`${styles.lines} ruled`}>
      {items.map((item) => (
        <li key={item.n} data-fresh={fresh.includes(item.n) || undefined}>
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
          {item.mark && <i>{item.mark}</i>}
        </li>
      ))}
    </ol>
  )
}

const factLines = (facts: Fact[], fresh?: number[], seeLesson?: (n: number) => (() => void) | undefined) => (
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
      return { n: f.n, text, mark: f.how && <OriginMark how={f.how} /> }
    })}
    fresh={fresh}
  />
)

/**
 * The sections of a pupil's notebook panel, beside the lesson: the facts the user taught, its guesses with the facts
 * they came from, the exams (the open doubts first, then each round), the diploma, the map and the sources. A section
 * with nothing in it says what will appear there. `openDoubt` lists the open doubts as buttons, and `seeLesson` turns
 * each fact a lesson noted into a button to the message that taught it.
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
  const sections: NotebookSection[] = []
  sections.push({
    key: 'facts',
    label: 'Fatos',
    mark: 'var(--section-facts)',
    count: facts.length,
    line: 'Cada frase que você ensinou, com um número.',
    empty: facts.length ? null : 'Ainda em branco. Ensine a primeira coisa.',
    body: factLines(facts, fresh, seeLesson),
  })
  sections.push({
    key: 'guesses',
    label: 'Palpites',
    mark: 'var(--section-guesses)',
    count: guesses.length,
    line: `Conclusões que ${pupil.name} tirou dos seus fatos e você confirmou.`,
    empty: guesses.length ? null : `Nenhum ainda. Eles aparecem quando ${pupil.name} tira uma conclusão dos seus fatos e você confirma.`,
    body: <Lines items={guesses.map((g) => ({ n: g.n, text: `Acho que ${g.text}.`, note: because(g.from ?? []) }))} />,
  })
  sections.push({
    key: 'exams',
    label: 'Provas',
    mark: 'var(--section-exam)',
    count: pupil.doubts.length,
    line: 'Cada rodada, as dúvidas que voltaram para você e o que aconteceu com cada pergunta.',
    empty: null,
    body: <ExamsPage id={pupil.id} openDoubt={openDoubt} />,
  })
  sections.push({ key: 'diploma', label: 'Diploma', line: '', empty: null, body: <DiplomaPage id={pupil.id} /> })
  sections.push({
    key: 'map',
    label: 'Mapa',
    line: 'Dois fatos se ligam quando usam uma mesma palavra que você ensinou.',
    empty: null,
    body: <FactMap map={knowledgeMap(pupil.notebook, pupil.doubts)} fresh={fresh} />,
  })
  sections.push({
    key: 'sources',
    label: 'Fontes',
    count: sources.length,
    line: 'Páginas que você guardou numa busca. Não são fatos e não entram na prova.',
    empty: sources.length ? null : 'Nenhuma. As fontes que você guardar numa busca aparecem aqui.',
    body: (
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
    ),
  })
  return sections
}
