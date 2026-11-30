'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { progressOf, titleOf } from '../../lib/achievements'
import { ACHIEVEMENTS as BADGES, progressOf as pointsOf, TIERS } from '../../lib/badges'
import { titleFor } from '../../lib/levels'
import type { Origin } from '../../lib/origin'
import { AREAS, type PupilRecord } from '../../lib/pupils'
import { useBadges, usePreferences, usePupils } from '../../lib/storage'
import { AchievementsPanel } from '../achievements/AchievementsPanel'
import type { Tier } from '../achievements/seal'
import { Icon } from '../icons'
import { Card, Empty } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import { Pill } from '../shell/Pill'
import { Section } from '../shell/Section'
import { Stationery, type StationeryName } from '../stationery/Stationery'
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
function You({ summary, pupils }: { summary: Summary; pupils: PupilRecord[] }) {
  const { title, next } = titleFor(pupils)
  const { totals, teaching, learned, days } = summary
  const tiles: [number, string, string, string, StationeryName][] = [
    [totals.facts, 'fato ensinado', 'fatos ensinados', 'Frases suas no caderno, sem os palpites do pupilo.', 'cards'],
    [totals.topics, 'tema', 'temas', 'Assuntos diferentes entre os seus pupilos.', 'pencil'],
    [totals.exams, 'prova feita', 'provas feitas', 'Provas dos especialistas, de todas as rodadas.', 'ruler'],
    [totals.doubts, 'dúvida aberta', 'dúvidas abertas', 'Perguntas de prova que ainda esperam uma explicação.', 'eraser'],
    [teaching.corrected, 'fato corrigido', 'fatos corrigidos', 'Fatos que você trocou depois de ensinar.', 'pencil'],
    [learned, 'dúvida resolvida', 'dúvidas resolvidas', 'Perguntas que o pupilo errou numa prova e acertou depois.', 'cards'],
  ]
  const inStrip = days.weeks.flat().filter((d) => d.taught)

  return (
    <Section title={`Você é ${title.name}`} line={`${title.line}${next ? ` Próximo título: ${next.name}. ${next.line}` : ''}`}>
      <div className={styles.two}>
        <Card
          title="Perguntas que viraram fato"
          line="Quantas vezes, depois de o pupilo perguntar “por quê” ou “como”, a sua resposta entrou no caderno como um fato novo."
        >
          {teaching.asked ? (
            <>
              <div className={styles.figured}>
                <p className={styles.big}>
                  <b>{teaching.answered}</b> de {teaching.asked}
                </p>
                <Stationery name="ruler" size={56} />
              </div>
              <span className={styles.bar} style={{ '--score': teaching.answered / teaching.asked } as CSSProperties} />
            </>
          ) : (
            <p className={styles.big}>Ainda nenhuma</p>
          )}
        </Card>

        <Card title="Dias com aula" line="Dias em que você ensinou pelo menos um fato novo a algum pupilo.">
          <p className={styles.big}>
            <b>{days.taught}</b> {days.taught === 1 ? 'dia' : 'dias'}
          </p>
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
        </Card>
      </div>

      <Card title="Em números">
        <dl className={styles.totals}>
          {tiles.map(([value, one, many, line, figure]) => (
            <div key={many}>
              <dt>
                {value === 1 ? one : many}
                <span>{line}</span>
              </dt>
              <dd>{value}</dd>
              <span className={styles.glyph}>
                <Stationery name={figure} size={32} />
              </span>
            </div>
          ))}
        </dl>
      </Card>
      <p className="muted small">Contado a partir do que está guardado neste navegador, somando todos os seus pupilos.</p>
    </Section>
  )
}

/** How the facts came and the study areas, across every pupil: "Como você ensina" in Progresso. */
function HowYouTeach({ summary }: { summary: Summary }) {
  const { teaching, areas } = summary
  return (
    <Section title="Como você ensina" line="Somando todos os seus pupilos.">
      <div className={styles.two}>
        <Card title="Como os fatos chegaram ao caderno" line="Cada fato ensinado, pelo jeito como você o deu.">
          <ul className={styles.how}>
            {ORIGINS.map((how) => (
              <li key={how}>
                <OriginMark how={how} label />
                <span className={styles.bar} style={{ '--score': teaching.facts ? teaching.how[how] / teaching.facts : 0 } as CSSProperties} />
                <b>{teaching.how[how]}</b>
              </li>
            ))}
          </ul>
        </Card>

        {areas && (
          <Card title="Por área" line="Pelos assuntos sugeridos de cada área. Um assunto que você escreveu conta em Outros assuntos.">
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
          </Card>
        )}
      </div>
    </Section>
  )
}

const NONE = (
  <Empty
    icon={<Icon name="progress" />}
    title="Ainda não há nada para mostrar"
    text="Crie um pupilo e ensine um assunto. O que você ensinou aparece aqui."
    action={
      <Link className="primary" href="/">
        Criar um pupilo
      </Link>
    }
  />
)

/** "Você como professor" in Progresso: the user as a teacher, from what the records in this browser say. */
export function Overview() {
  const [pupils] = usePupils()
  const [preferences] = usePreferences()
  if (!pupils) return null
  if (!pupils.length) return NONE
  return <You summary={summarise(pupils, preferences.areas)} pupils={pupils} />
}

/** "Como você ensina" in Progresso: how the facts came to the notebooks, and the study areas. */
export function Teaching() {
  const [pupils] = usePupils()
  const [preferences] = usePreferences()
  if (!pupils) return null
  if (!pupils.length) return NONE
  return <HowYouTeach summary={summarise(pupils, preferences.areas)} />
}

/** "Conquistas" of Progresso: every achievement as a badge, with what is left for the next tier. */
/** The badges: each one the user earned and the item it released for every pupil, then the ones still to earn and what earns them. */
export function Badges() {
  const badges = useBadges()
  const [pupils] = usePupils()
  const points = (pupils ?? []).reduce((sum, p) => sum + pointsOf(p).points, 0)
  const row = (b: (typeof BADGES)[number], earned: boolean) => (
    <ListRow
      key={b.id}
      title={b.title}
      line={earned ? `${b.did}. Liberou: ${b.reward}.` : `${b.how}. Libera: ${b.reward}.`}
      trailing={'tier' in b && b.tier ? <Pill>{TIERS[b.tier]}</Pill> : undefined}
    />
  )
  return (
    <Section
      title="Insígnias"
      line={`${points} ${points === 1 ? 'ponto' : 'pontos'} · ${badges.length} de ${BADGES.length} insígnias. Cada uma libera um acessório para os pupilos, em "…" › Acessórios.`}
    >
      {badges.length > 0 && <List label="Conquistadas">{BADGES.filter((b) => badges.includes(b.id)).map((b) => row(b, true))}</List>}
      <List label="Para conquistar">{BADGES.filter((b) => !badges.includes(b.id)).map((b) => row(b, false))}</List>
    </Section>
  )
}

export function Achievements() {
  const [pupils] = usePupils()
  if (!pupils) return null
  const achievements = progressOf(pupils)
  return (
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
  )
}
