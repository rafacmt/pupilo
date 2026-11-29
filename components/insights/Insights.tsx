'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { progressOf, titleOf } from '../../lib/achievements'
import { titleFor } from '../../lib/levels'
import type { Origin } from '../../lib/origin'
import { AREAS } from '../../lib/pupils'
import { usePreferences, usePupils } from '../../lib/storage'
import { AchievementsPanel } from '../achievements/AchievementsPanel'
import type { Tier } from '../achievements/seal'
import { TeacherTitle } from '../achievements/TeacherTitle'
import { PageShell } from '../onboarding/PageShell'
import { OriginMark } from '../voice/OriginMark'
import styles from './Insights.module.css'
import { type Insights as Summary, summarise } from './summary'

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

/** "Meu conhecimento": what the records in this browser say about what the user taught and what is still open. */
export function Insights() {
  const [pupils] = usePupils()
  const [preferences] = usePreferences()
  if (!pupils) return null
  const summary = summarise(pupils, preferences.areas)
  const achievements = progressOf(pupils)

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
    </PageShell>
  )
}
