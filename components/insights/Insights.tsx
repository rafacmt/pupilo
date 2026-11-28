'use client'

import Link from 'next/link'
import { type CSSProperties, useState } from 'react'
import { knowledgeMap } from '../../lib/map'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { FactMap } from '../map/FactMap'
import { PageShell } from '../onboarding/PageShell'
import { coverColor } from '../pupil/color'
import { stillOf } from '../pupil/stills'
import { QUESTIONS } from '../room/useExam'
import styles from './Insights.module.css'
import { type PupilInsight, type QuestionStatus, summarise } from './summary'

const GROUPS: { status: QuestionStatus; title: string }[] = [
  { status: 'known', title: 'Já sabe' },
  { status: 'learned', title: 'Aprendeu depois' },
  { status: 'rejected', title: 'Respondeu e não foi aceito' },
  { status: 'open', title: 'Ainda em aberto' },
]
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function Still({ pupil }: { pupil: PupilRecord }) {
  // biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise
  return <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil))} alt="" />
}

function PupilBlock({ pupil, insight, rename, remove }: { pupil: PupilRecord; insight: PupilInsight; rename: (name: string) => void; remove: () => void }) {
  const [mode, setMode] = useState<'view' | 'rename' | 'remove'>('view')
  const [name, setName] = useState(pupil.name)
  const asked = GROUPS.some((g) => insight.questions[g.status].length > 0)

  return (
    <section className={styles.pupil} data-pupil={pupil.color} aria-label={pupil.name}>
      <header className={styles.who}>
        <div className={styles.thumb}>
          <Still pupil={pupil} />
        </div>
        <div>
          <h2>{pupil.name}</h2>
          <p className="muted small">
            {pupil.topic} · {count(insight.facts, 'fato', 'fatos')}
          </p>
        </div>
        <Link className="quiet" href={`/pupils/${pupil.id}`}>
          Abrir
        </Link>
      </header>

      {insight.history.length > 0 ? (
        <ol className={styles.rounds} aria-label="Nota de cada prova">
          {insight.history.map(({ round, score }, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the exams never reorder
            <li key={i}>
              <span className="muted small">{round ? `Rodada ${round}` : `Prova ${i + 1}`}</span>
              <span className={styles.bar} style={{ '--score': score / QUESTIONS } as CSSProperties} />
              <b className={styles.round}>
                {score} de {QUESTIONS}
              </b>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted small">Ainda sem prova.</p>
      )}

      {pupil.notebook.length > 0 && <FactMap map={knowledgeMap(pupil.notebook, pupil.doubts)} />}

      {asked && (
        <div className={styles.groups}>
          {GROUPS.map(
            ({ status, title }) =>
              insight.questions[status].length > 0 && (
                <div key={status} className={styles.group} data-status={status}>
                  <h3>
                    {title} <span>{insight.questions[status].length}</span>
                  </h3>
                  <ul>
                    {insight.questions[status].map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ul>
                </div>
              ),
          )}
        </div>
      )}

      <footer className={styles.manage}>
        {mode === 'view' && (
          <>
            <button type="button" className="quiet" onClick={() => setMode('rename')}>
              Renomear
            </button>
            <button type="button" className="quiet" onClick={() => setMode('remove')}>
              Apagar
            </button>
          </>
        )}
        {mode === 'rename' && (
          <form
            className={styles.rename}
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) rename(name.trim())
              setMode('view')
            }}
          >
            {/* biome-ignore lint/a11y/noAutofocus: the field appears because the user asked to rename */}
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} aria-label="Novo nome" autoFocus />
            <button type="button" className="quiet" onClick={() => setMode('view')}>
              Cancelar
            </button>
            <button type="submit" className="primary" disabled={!name.trim()}>
              Salvar
            </button>
          </form>
        )}
        {mode === 'remove' && (
          <div className={styles.confirm} role="alert">
            <p>
              <b>Apagar {pupil.name}?</b> O caderno, a conversa e as provas somem deste navegador. Não tem volta.
            </p>
            <button type="button" className="quiet" onClick={() => setMode('view')}>
              Cancelar
            </button>
            <button type="button" className={styles.danger} onClick={remove}>
              Apagar
            </button>
          </div>
        )}
      </footer>
    </section>
  )
}

/** "Meu conhecimento": what the records in this browser say about what the user taught and what is still open. */
export function Insights() {
  const [pupils, update] = usePupils()
  if (!pupils) return null
  const { review, totals, pupils: each, teaching } = summarise(pupils)
  const reviewed = review && pupils.find((p) => p.id === review.id)

  if (pupils.length === 0)
    return (
      <PageShell title="Meu conhecimento">
        <div className={styles.empty}>
          <h2>Ainda não há nada para mostrar</h2>
          <p className="muted">Crie um pupilo, ensine um assunto e faça uma prova. O que você ensinou e o que ficou em aberto aparece aqui.</p>
          <Link className="primary" href="/">
            Criar pupilo
          </Link>
        </div>
      </PageShell>
    )

  return (
    <PageShell title="Meu conhecimento">
      {review && reviewed && (
        <section className={styles.review} data-pupil={review.color} aria-label="Hora de revisar">
          <div className={styles.reviewText}>
            <span className={styles.eyebrow}>Hora de revisar</span>
            <h2>{review.topic}</h2>
            <p>
              {review.name} voltou da prova com {count(review.doubts, 'dúvida', 'dúvidas')}.
            </p>
            <Link className="primary" href={`/pupils/${review.id}`}>
              Revisar com {review.name}
            </Link>
          </div>
          <div className={styles.reviewPupil}>
            <Still pupil={reviewed} />
          </div>
        </section>
      )}

      <dl className={styles.totals}>
        {[
          [totals.topics, totals.topics === 1 ? 'tema' : 'temas'],
          [totals.facts, totals.facts === 1 ? 'fato ensinado' : 'fatos ensinados'],
          [totals.exams, totals.exams === 1 ? 'prova feita' : 'provas feitas'],
          [totals.doubts, totals.doubts === 1 ? 'dúvida aberta' : 'dúvidas abertas'],
        ].map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {each.map((insight) => {
        const pupil = pupils.find((p) => p.id === insight.id)
        return (
          pupil && (
            <PupilBlock
              key={pupil.id}
              pupil={pupil}
              insight={insight}
              rename={(name) => update((all) => all.map((p) => (p.id === pupil.id ? { ...p, name } : p)))}
              remove={() => update((all) => all.filter((p) => p.id !== pupil.id))}
            />
          )
        )
      })}

      <section className={styles.teaching} aria-label="Como você ensina">
        <h2>Como você ensina</h2>
        <ul>
          <li>
            <b>{teaching.facts}</b> {teaching.facts === 1 ? 'fato ensinado' : 'fatos ensinados'}:
          </li>
          <li>
            <b>{teaching.how.spoken}</b> {teaching.how.spoken === 1 ? 'falado' : 'falados'}, <b>{teaching.how.typed}</b>{' '}
            {teaching.how.typed === 1 ? 'digitado' : 'digitados'} e <b>{teaching.how.pasted}</b> {teaching.how.pasted === 1 ? 'colado' : 'colados'}.
          </li>
          <li>
            <b>{teaching.corrected}</b> {teaching.corrected === 1 ? 'fato corrigido' : 'fatos corrigidos'} depois de ensinar.
          </li>
          <li>
            {teaching.asked === 0 ? (
              'Seus pupilos ainda não perguntaram por quê nem como.'
            ) : (
              <>
                Em <b>{teaching.answered}</b> de <b>{teaching.asked}</b> perguntas de “por quê” ou “como”, a sua resposta virou um fato novo.
              </>
            )}
          </li>
        </ul>
      </section>
    </PageShell>
  )
}
