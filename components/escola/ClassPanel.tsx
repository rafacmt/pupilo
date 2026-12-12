'use client'

import { useCallback, useEffect, useState } from 'react'
import { type Attention, attention, type ClassOverview, missRate } from '../../lib/escola'
import { useText } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { Card } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import { Page } from '../shell/Page'
import { Pill } from '../shell/Pill'
import styles from './Escola.module.css'

const TEXT = {
  pt: {
    title: 'Turma',
    loading: 'Abrindo a turma…',
    denied: 'Só o professor da turma vê este painel. Entre pela página Escola.',
    refresh: 'Atualizar',
    code: 'Código da turma',
    share: 'Os alunos entram em /class com este código e o primeiro nome.',
    students: 'Alunos',
    facts: 'Fatos ensinados',
    doubts: 'Dúvidas abertas',
    exams: 'Provas feitas',
    stuck: 'A turma trava aqui',
    stuckLine: 'As perguntas da última prova que mais pupilos não acertaram. Sem gabarito: só a pergunta.',
    noGaps: 'Nenhuma prova feita ainda.',
    missed: (m: number, a: number) => `${m} de ${a} não acertaram`,
    list: 'Alunos da turma',
    listLine: 'Nota da última prova, fatos ensinados e o que pede sua atenção.',
    row: (s: { facts: number; pasted: number; doubts: number }) => `${s.facts} fatos · ${s.pasted} colados · ${s.doubts} dúvidas`,
    score: (s: number, a: number) => (a ? `${s}/${a}` : 'sem prova'),
    reasons: { pasted: 'colou mais da metade', idle: '7 dias sem aula', overconfident: 'previu mais do que tirou' } as Record<Attention, string>,
    fictional: 'fictício',
  },
  en: {
    title: 'Class',
    loading: 'Opening the class…',
    denied: "Only the class's teacher sees this panel. Enter from the Escola page.",
    refresh: 'Refresh',
    code: 'Class code',
    share: 'Students join at /class with this code and their first name.',
    students: 'Students',
    facts: 'Facts taught',
    doubts: 'Open doubts',
    exams: 'Exams taken',
    stuck: 'Where the class gets stuck',
    stuckLine: 'The questions of the latest exam that most pupils missed. No answer key: only the question.',
    noGaps: 'No exam taken yet.',
    missed: (m: number, a: number) => `${m} of ${a} missed it`,
    list: "The class's students",
    listLine: 'Latest exam score, facts taught and what needs your attention.',
    row: (s: { facts: number; pasted: number; doubts: number }) => `${s.facts} facts · ${s.pasted} pasted · ${s.doubts} doubts`,
    score: (s: number, a: number) => (a ? `${s}/${a}` : 'no exam'),
    reasons: { pasted: 'pasted over half', idle: '7 days without a lesson', overconfident: 'predicted more than scored' } as Record<Attention, string>,
    fictional: 'fictional',
  },
}

/** The teacher's panel of one class: its code, four numbers, the questions it misses most, and each student. */
export function ClassPanel({ id }: { id: string }) {
  const t = useText(TEXT)
  const [overview, setOverview] = useState<ClassOverview | null | 'denied'>(null)

  const load = useCallback(async () => {
    const db = supabase()
    if (!db) return setOverview('denied')
    const { data, error } = await db.rpc('class_overview', { p_class: id })
    setOverview(error ? 'denied' : (data as ClassOverview))
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (overview === null)
    return (
      <Page title={t.title}>
        <p className="muted">{t.loading}</p>
      </Page>
    )
  if (overview === 'denied')
    return (
      <Page title={t.title}>
        <p className="muted">{t.denied}</p>
      </Page>
    )

  const { students, gaps } = overview
  const now = Date.now()
  const sum = (pick: (s: (typeof students)[number]) => number) => students.reduce((n, s) => n + pick(s), 0)

  return (
    <Page
      title={`${overview.class.name} · ${overview.class.subject}`}
      line={overview.assignments.map((a) => a.topic).join(' · ')}
      action={
        <button type="button" onClick={load}>
          {t.refresh}
        </button>
      }
    >
      <Card title={t.code} line={t.share}>
        <p className={styles.code}>
          <output data-testid="join-code">{overview.class.join_code}</output>
        </p>
      </Card>
      <dl className={styles.numbers}>
        <div>
          <dt>{t.students}</dt>
          <dd>{students.length}</dd>
        </div>
        <div>
          <dt>{t.facts}</dt>
          <dd>{sum((s) => s.facts)}</dd>
        </div>
        <div>
          <dt>{t.doubts}</dt>
          <dd>{sum((s) => s.doubts)}</dd>
        </div>
        <div>
          <dt>{t.exams}</dt>
          <dd>{students.filter((s) => s.answered > 0).length}</dd>
        </div>
      </dl>
      <Card title={t.stuck} line={t.stuckLine}>
        {gaps.length === 0 ? (
          <p className="muted">{t.noGaps}</p>
        ) : (
          <List label={t.stuck} divided>
            {gaps.slice(0, 3).map((g) => (
              <ListRow
                key={`${g.assignment_id}-${g.question_no}`}
                title={g.question ?? `#${g.question_no}`}
                line={
                  <span className={styles.stack}>
                    {t.missed(g.missed, g.answered)}
                    <span className={styles.bar}>
                      <i style={{ width: `${Math.round(missRate(g) * 100)}%` }} />
                    </span>
                  </span>
                }
              />
            ))}
          </List>
        )}
      </Card>
      <Card title={t.list} line={t.listLine} count={students.length}>
        <List label={t.list} divided>
          {students.map((s) => (
            <ListRow
              key={s.member_id}
              title={s.name}
              line={
                <span className={styles.pills}>
                  {t.row(s)}
                  {attention(s, now).map((r) => (
                    <Pill key={r}>{t.reasons[r]}</Pill>
                  ))}
                  {s.demo && <Pill>{t.fictional}</Pill>}
                </span>
              }
              trailing={<Pill tone="pupil">{t.score(s.score, s.answered)}</Pill>}
            />
          ))}
        </List>
      </Card>
    </Page>
  )
}
