'use client'

import Link from 'next/link'
import { usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import { Card, Empty } from '../shell/Card'
import styles from './NotebookPage.module.css'
import { type NotebookSection, notebookSections } from './NotebookSections'

const card = (s: NotebookSection) => (
  <Card key={s.key} title={s.label} mark={s.mark} count={s.count} line={s.line}>
    {s.empty ? <p className="muted">{s.empty}</p> : s.body}
  </Card>
)

/**
 * The notebook of one pupil as a page, read-only: what it already knew, the facts the user taught, its guesses with
 * the facts they came from, the map and the sources. A fact changes only by teaching, in the lesson.
 */
export function NotebookPage({ id }: { id: string }) {
  const [pupils, update] = usePupils()
  const pupil = pupils?.find((p) => p.id === id)
  if (!pupil) return null
  const opened = () => update((all) => all.map((p) => (p.id === id ? { ...p, sourceRead: p.sourceRead ?? 'opened' } : p)))

  if (!pupil.notebook.length)
    return (
      <Empty
        icon={<Icon name="notebook" />}
        title="O caderno está vazio"
        text={`Cada fato que você ensinar a ${pupil.name} aparece aqui, com as suas palavras.`}
      />
    )

  const sections = notebookSections(pupil, { opened }).filter((s) => s.key !== 'guesses' || !s.empty)
  return (
    <>
      <div className={styles.columns}>
        <div className={styles.column}>{sections.filter((s) => s.key === 'prior' || s.key === 'facts' || s.key === 'guesses').map(card)}</div>
        <div className={styles.column}>{sections.filter((s) => s.key === 'map' || s.key === 'sources').map(card)}</div>
      </div>
      <div>
        <Link className="quiet" href={`/pupils/${id}/sheet`}>
          Folha para o professor
        </Link>
      </div>
    </>
  )
}
