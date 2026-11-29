'use client'

import Link from 'next/link'
import { type CSSProperties, useState } from 'react'
import { type Progress, progressOf, sealsOf, titleOf } from '../../lib/achievements'
import { LEVELS, levelOf, titleFor } from '../../lib/levels'
import { knowledgeMap } from '../../lib/map'
import type { Origin } from '../../lib/origin'
import { AREAS, type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { AchievementsPanel } from '../achievements/AchievementsPanel'
import { Badge } from '../achievements/Badge'
import { LevelMark } from '../achievements/LevelMark'
import type { Tier } from '../achievements/seal'
import { TeacherTitle } from '../achievements/TeacherTitle'
import { FactMap } from '../map/FactMap'
import { PageShell } from '../onboarding/PageShell'
import { coverColor } from '../pupil/color'
import { stillOf } from '../pupil/stills'
import { QUESTIONS } from '../room/useExam'
import { OriginMark } from '../voice/OriginMark'
import styles from './Insights.module.css'
import { type PupilInsight, type QuestionStatus, type Insights as Summary, summarise } from './summary'

const GROUPS: { status: QuestionStatus; title: string }[] = [
  { status: 'known', title: 'Já sabe' },
  { status: 'learned', title: 'Aprendeu depois' },
  { status: 'rejected', title: 'Respondeu e não foi aceito' },
  { status: 'open', title: 'Ainda em aberto' },
]
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const ORIGINS: Origin[] = ['spoken', 'typed', 'pasted']
const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const dayName = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
}

/** The user as a teacher, across every pupil: counts only, with no goal, streak or score of their own. */
function You({ summary, earned, total }: { summary: Summary; earned: number; total: number }) {
  const { title, next } = titleFor(earned)
  const { totals, teaching, learned, areas, days } = summary
  const tiles: [number, string, string, string][] = [
    [totals.facts, 'fato ensinado', 'fatos ensinados', 'Frases suas no caderno, sem os palpites do pupilo.'],
    [totals.topics, 'tema', 'temas', 'Assuntos diferentes entre os seus pupilos.'],
    [totals.exams, 'prova feita', 'provas feitas', 'Provas dos especialistas, de todas as rodadas.'],
    [totals.doubts, 'dúvida aberta', 'dúvidas abertas', 'Perguntas de prova que ainda esperam uma explicação.'],
    [teaching.corrected, 'fato corrigido', 'fatos corrigidos', 'Fatos que você trocou depois de ensinar.'],
    [learned, 'dúvida resolvida', 'dúvidas resolvidas', 'Perguntas que o pupilo errou numa prova e acertou depois.'],
  ]
  const inStrip = days.weeks.flat().filter((d) => d.taught)

  return (
    <section className={styles.you} aria-labelledby="you-title">
      <div className={styles.youHead}>
        <h2 id="you-title">Você como professor</h2>
        <p className="muted small">Contado a partir do que está guardado neste navegador, somando todos os seus pupilos.</p>
      </div>

      <TeacherTitle
        title={`Você é ${title.name}`}
        caption={`${title.line} ${earned} de ${total} conquistas.`}
        progress={next ? { value: earned, next: next.from, label: `${earned} de ${next.from} conquistas para ${next.name}` } : undefined}
      />

      <div className={styles.feature}>
        <h3>Perguntas que viraram fato</h3>
        {teaching.asked ? (
          <>
            <p className={styles.big}>
              <b>{teaching.answered}</b> de {teaching.asked}
            </p>
            <span className={styles.bar} style={{ '--score': teaching.answered / teaching.asked } as CSSProperties} />
          </>
        ) : (
          <p className={styles.big}>Ainda nenhuma</p>
        )}
        <p className="muted small">Quantas vezes, depois de o pupilo perguntar “por quê” ou “como”, a sua resposta entrou no caderno como um fato novo.</p>
      </div>

      <dl className={styles.totals}>
        {tiles.map(([value, one, many, line]) => (
          <div key={many}>
            <dt>
              {value === 1 ? one : many}
              <span>{line}</span>
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.block}>
        <h3>Como os fatos chegaram ao caderno</h3>
        <p className="muted small">Cada fato ensinado, pelo jeito como você o deu.</p>
        <ul className={styles.how}>
          {ORIGINS.map((how) => (
            <li key={how}>
              <OriginMark how={how} label />
              <span className={styles.bar} style={{ '--score': teaching.facts ? teaching.how[how] / teaching.facts : 0 } as CSSProperties} />
              <b>{teaching.how[how]}</b>
            </li>
          ))}
        </ul>
      </div>

      {areas && (
        <div className={styles.block}>
          <h3>Por área</h3>
          <p className="muted small">Pelos assuntos sugeridos de cada área. Um assunto que você escreveu conta em Outros assuntos.</p>
          <table className={styles.areas}>
            <thead>
              <tr>
                <th scope="col">Área</th>
                <th scope="col">Fatos</th>
                <th scope="col">Provas</th>
              </tr>
            </thead>
            <tbody>
              {areas.map((row) => (
                <tr key={row.area ?? 'other'}>
                  <th scope="row">{AREAS.find((a) => a.value === row.area)?.label ?? 'Outros assuntos'}</th>
                  <td>{row.facts}</td>
                  <td>{row.exams}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={styles.block}>
        <h3>Dias com aula</h3>
        <p className={styles.big}>
          <b>{days.taught}</b> {days.taught === 1 ? 'dia' : 'dias'}
        </p>
        <p className="muted small">Dias em que você ensinou pelo menos um fato novo a algum pupilo.</p>
        <div className={styles.strip} aria-hidden="true">
          {WEEKDAYS.map((w, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two weekdays share a letter, and the order never changes
            <span key={i} className={styles.weekday}>
              {w}
            </span>
          ))}
          {days.weeks.flat().map((d) => (
            <i key={d.day} data-taught={d.taught || undefined} data-later={d.later || undefined} />
          ))}
        </div>
        <p className="muted small">Últimas quatro semanas.</p>
        <ul className={styles.hidden}>
          {inStrip.length ? inStrip.map((d) => <li key={d.day}>Aula em {dayName(d.day)}</li>) : <li>Nenhum dia com aula nas últimas quatro semanas.</li>}
        </ul>
        {days.undated && <p className="muted small">Pupilos criados antes desta versão não guardaram os dias de aula, por isso não entram nesta conta.</p>}
      </div>
    </section>
  )
}

function Still({ pupil }: { pupil: PupilRecord }) {
  // biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise
  return <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil), sealsOf(pupil))} alt="" />
}

function PupilBlock({ pupil, insight, rename, remove }: { pupil: PupilRecord; insight: PupilInsight; rename: (name: string) => void; remove: () => void }) {
  const [mode, setMode] = useState<'view' | 'rename' | 'remove'>('view')
  const [name, setName] = useState(pupil.name)
  const seals = sealsOf(pupil)
  const achieved = progressOf([pupil])
  const asked = GROUPS.some((g) => insight.questions[g.status].length > 0)

  return (
    <section className={styles.pupil} data-pupil={pupil.color} aria-label={pupil.name}>
      <header className={styles.who}>
        <div className={styles.thumb}>
          <Still pupil={pupil} />
        </div>
        <div>
          <h2>
            {pupil.name} <LevelMark level={levelOf(pupil)} label={LEVELS[levelOf(pupil) - 1].name} showLabel />
          </h2>
          <p className="muted small">
            {pupil.topic} · {count(insight.facts, 'fato', 'fatos')}
            {levelOf(pupil) === 4 && (
              <>
                {' · '}
                <Link href={`/pupils/${pupil.id}/diploma`}>Diploma</Link>
              </>
            )}
          </p>
        </div>
        <Link className="quiet" href={`/pupils/${pupil.id}`}>
          Abrir
        </Link>
      </header>

      {seals.length > 0 && (
        <ul className={styles.seals} aria-label={`Conquistas de ${pupil.name}`}>
          {seals.map((s) => (
            <li key={s.id}>
              <Badge id={s.id} tier={s.tier} label={titleOf(achieved.find((a) => a.id === s.id) as Progress)} description="" compact />
            </li>
          ))}
        </ul>
      )}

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
  const [preferences] = usePreferences()
  if (!pupils) return null
  const summary = summarise(pupils, preferences.areas)
  const achievements = progressOf(pupils)
  const { review, pupils: each } = summary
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
      <You summary={summary} earned={achievements.filter((a) => a.tier > 0).length} total={achievements.length} />
      <div id="conquistas">
        <AchievementsPanel
          heading="Conquistas"
          count={`${achievements.filter((a) => a.tier > 0).length} de ${achievements.length} conquistas`}
          badges={achievements.map((a) => ({
            id: a.id,
            label: titleOf(a),
            description: a.ask ?? a.description,
            tier: a.tier as Tier,
            progress: a.next !== null && a.next > 1 ? { value: Math.min(a.value, a.next), next: a.next } : undefined,
          }))}
          empty={{ title: 'Nenhuma conquista ainda', text: 'A primeira chega quando você ensinar o primeiro fato a um pupilo.' }}
        />
      </div>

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
    </PageShell>
  )
}
