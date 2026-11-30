'use client'

import Link from 'next/link'
import { because } from '../../lib/core/lines'
import type { Fact } from '../../lib/core/notebook'
import { knowledgeMap } from '../../lib/map'
import { usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import { FactMap } from '../map/FactMap'
import { Card, Empty } from '../shell/Card'
import { OriginMark } from '../voice/OriginMark'
import styles from './NotebookPage.module.css'

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <ol className={`${styles.lines} ruled`}>
      {facts.map((f) => (
        <li key={f.n}>
          <span>{f.n}</span>
          <p>
            {f.text}
            {f.how && (
              <small>
                <OriginMark how={f.how} label />
              </small>
            )}
          </p>
        </li>
      ))}
    </ol>
  )
}

/**
 * The notebook of one pupil as a page, read-only: what it already knew, the facts the user taught, its guesses with
 * the facts they came from, the map and the sources. A fact changes only by teaching, in the lesson.
 */
export function NotebookPage({ id }: { id: string }) {
  const [pupils, update] = usePupils()
  const pupil = pupils?.find((p) => p.id === id)
  if (!pupil) return null
  const facts = pupil.notebook.filter((f) => !f.from)
  const known = facts.filter((f) => f.prior)
  const taught = facts.filter((f) => !f.prior)
  const guesses = pupil.notebook.filter((f) => f.from)
  const sources = pupil.sources ?? []
  const opened = () => update((all) => all.map((p) => (p.id === id ? { ...p, sourceRead: p.sourceRead ?? 'opened' } : p)))

  if (!pupil.notebook.length)
    return (
      <Empty
        icon={<Icon name="notebook" />}
        title="O caderno está vazio"
        text={`Cada fato que você ensinar a ${pupil.name} aparece aqui, com as suas palavras.`}
      />
    )

  return (
    <>
      <div className={styles.columns}>
        <div className={styles.column}>
          {known.length > 0 && (
            <Card title="Já sabia" mark="var(--section-facts)" count={known.length}>
              <Facts facts={known} />
            </Card>
          )}
          <Card title="Fatos" mark="var(--section-facts)" count={taught.length} line="Cada frase que você ensinou, com um número.">
            {taught.length ? <Facts facts={taught} /> : <p className="muted">Ainda em branco. Ensine a primeira coisa.</p>}
          </Card>
          {guesses.length > 0 && (
            <Card
              title="Palpites"
              mark="var(--section-guesses)"
              count={guesses.length}
              line={`Conclusões que ${pupil.name} tirou dos seus fatos e você confirmou.`}
            >
              <ol className={`${styles.lines} ruled`}>
                {guesses.map((g) => (
                  <li key={g.n}>
                    <span>{g.n}</span>
                    <p>
                      Acho que {g.text}. <small>{because(g.from ?? [])}</small>
                    </p>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>
        <div className={styles.column}>
          <Card title="Mapa" line="Dois fatos se ligam quando usam uma mesma palavra que você ensinou.">
            <FactMap map={knowledgeMap(pupil.notebook, pupil.doubts)} />
          </Card>
          <Card title="Fontes" count={sources.length} line="Páginas que você guardou numa busca. Não são fatos e não entram na prova.">
            {sources.length ? (
              <ul className={styles.sources}>
                {sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" onClick={opened}>
                      {s.title}
                    </a>
                    <small className="muted">{new URL(s.url).hostname}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nenhuma. As fontes que você guardar numa busca aparecem aqui.</p>
            )}
          </Card>
        </div>
      </div>
      <div>
        <Link className="quiet" href={`/pupils/${id}/sheet`}>
          Folha para o professor
        </Link>
      </div>
    </>
  )
}
