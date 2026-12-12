'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { cumulative, howShares, type SchoolOverview, shares } from '../../lib/escola'
import { useLocale, useText } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { Button } from '../ui/Button'
import { AreaChart, Donut, Legend, type Part, Sparkline, StackedBar } from './charts'
import styles from './Escola.module.css'
import { EscolaShell } from './EscolaShell'
import { NewClass } from './NewClass'

const TEXT = {
  pt: {
    loading: 'Abrindo a escola…',
    failed: 'Não deu para abrir a escola agora.',
    school: 'Escola',
    hello: (n: string) => `Olá, ${n}.`,
    line: (c: number, s: number) => `${c} turmas, ${s} alunos. O que eles ensinaram aos pupilos, da turma que mais trava para a que menos trava.`,
    active: 'Ensinaram em 7 dias',
    facts: 'Fatos ensinados',
    doubts: 'Dúvidas abertas',
    exams: 'Provas dos pupilos',
    chart: 'Fatos ensinados nas últimas 8 semanas',
    now: (n: number) => `Agora · ${n} fatos`,
    classes: 'Turmas',
    classesLine: 'quem trava mais primeiro · clique para abrir',
    cls: 'Turma',
    knows: 'O que os pupilos sabem',
    taught: 'Ensinaram',
    weeks: '8 semanas',
    stuck: 'Travam',
    sabe: 'O pupilo sabe',
    errado: 'Ensinou errado',
    naoEnsinou: 'Ainda não ensinou',
    how: 'Como a escola ensina',
    typed: 'Escreveu',
    spoken: 'Falou',
    pasted: 'Colou',
    drawn: 'Desenhou',
    pastedCentre: 'colados',
    quiet: 'Turma mais quieta',
    quietLine: (a: number, s: number) => `Só ${a} de ${s} alunos ensinaram nos últimos 7 dias.`,
    staff: 'Código para professores',
    staffLine: 'Professores entram na escola com este código depois de criar a conta.',
    demo: 'Escola de demonstração: alunos fictícios.',
    out: 'Sair',
    coordinator: 'Coordenação',
    teacher: 'Professor',
  },
  en: {
    loading: 'Opening the school…',
    failed: "Couldn't open the school now.",
    school: 'School',
    hello: (n: string) => `Hello, ${n}.`,
    line: (c: number, s: number) => `${c} classes, ${s} students. What they taught their pupils, from the class most stuck to the least.`,
    active: 'Taught in 7 days',
    facts: 'Facts taught',
    doubts: 'Open doubts',
    exams: "Pupils' exams",
    chart: 'Facts taught in the last 8 weeks',
    now: (n: number) => `Now · ${n} facts`,
    classes: 'Classes',
    classesLine: 'most stuck first · click to open',
    cls: 'Class',
    knows: 'What the pupils know',
    taught: 'Taught',
    weeks: '8 weeks',
    stuck: 'Stuck',
    sabe: 'The pupil knows',
    errado: 'Taught wrong',
    naoEnsinou: 'Not taught yet',
    how: 'How the school teaches',
    typed: 'Typed',
    spoken: 'Spoke',
    pasted: 'Pasted',
    drawn: 'Drew',
    pastedCentre: 'pasted',
    quiet: 'Quietest class',
    quietLine: (a: number, s: number) => `Only ${a} of ${s} students taught in the last 7 days.`,
    staff: 'Code for teachers',
    staffLine: 'Teachers join the school with this code after creating their account.',
    demo: 'Demo school: fictional students.',
    out: 'Sign out',
    coordinator: 'Coordination',
    teacher: 'Teacher',
  },
}

const pct = (v: number) => `${Math.round(v * 100)}%`

/** The school panel: four numbers, facts per week, the classes from the most stuck, and how the school teaches. */
export function SchoolDashboard({ schoolId, onSignOut }: { schoolId: string; onSignOut: () => void }) {
  const t = useText(TEXT)
  const locale = useLocale()
  const [data, setData] = useState<SchoolOverview | null | 'failed'>(null)

  useEffect(() => {
    supabase()
      ?.rpc('school_overview', { p_school: schoolId })
      .then(({ data, error }) => setData(error ? 'failed' : (data as SchoolOverview)))
  }, [schoolId])

  if (data === null || data === 'failed')
    return (
      <EscolaShell>
        <p className={styles.muted}>{data === 'failed' ? t.failed : t.loading}</p>
      </EscolaShell>
    )

  const day = (iso: string) => new Date(iso).toLocaleDateString(locale === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: '2-digit' })
  const totals = cumulative(data.weeks)
  const how = howShares(data.how)
  const howParts: Part[] = [
    { value: how.pasted, color: 'var(--danger)', label: t.pasted },
    { value: how.spoken, color: 'var(--ink)', label: t.spoken },
    { value: how.typed, color: 'var(--muted)', label: t.typed },
    { value: how.drawn, color: 'var(--primary)', label: t.drawn },
  ]
  const quiet = [...data.classes].sort((a, b) => a.active / Math.max(1, a.students) - b.active / Math.max(1, b.students))[0]
  const outcomeParts = (o: ReturnType<typeof shares>): Part[] => [
    { value: o.knows, color: 'var(--success)', label: t.sabe },
    { value: o.wrong, color: 'var(--danger)', label: t.errado },
    { value: o.untaught, color: 'var(--subtle)', label: t.naoEnsinou },
  ]

  return (
    <EscolaShell
      crumbs={[{ label: t.school, value: data.school.name }]}
      me={
        <>
          {data.me.name} · {data.me.role === 'coordinator' ? t.coordinator : t.teacher} ·{' '}
          <Button variant="quiet" onClick={onSignOut}>
            {t.out}
          </Button>
        </>
      }
    >
      <section className={styles.hello}>
        <h1>{t.hello(data.me.name)}</h1>
        <p>{t.line(data.classes.length, data.totals.students)}</p>
        {data.school.is_demo && <p>{t.demo}</p>}
      </section>

      <section className={styles.panel}>
        <dl className={styles.kpis}>
          <div>
            <dt>{t.active}</dt>
            <dd>
              {data.totals.active}
              <small> / {data.totals.students}</small>
            </dd>
          </div>
          <div>
            <dt>{t.facts}</dt>
            <dd>{data.totals.facts}</dd>
          </div>
          <div>
            <dt>{t.doubts}</dt>
            <dd>{data.totals.doubts}</dd>
          </div>
          <div>
            <dt>{t.exams}</dt>
            <dd>{data.totals.exams}</dd>
          </div>
        </dl>
        <AreaChart values={totals} labels={data.weeks.map((w) => day(w.week))} label={t.chart} last={t.now(totals.at(-1) ?? 0)} />
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h2>{t.classes}</h2>
          <p>{t.classesLine}</p>
        </div>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t.cls}</th>
              <th className={styles.hideSmall}>{t.knows}</th>
              <th className={styles.num}>{t.taught}</th>
              <th className={styles.hideSmall}>{t.weeks}</th>
              <th className={styles.num}>{t.stuck}</th>
            </tr>
          </thead>
          <tbody>
            {data.classes.map((c, i) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/escola/turmas/${c.id}`}>{c.name}</Link>
                  <small>
                    {c.subject}
                    {c.topic ? ` · ${c.topic}` : ''}
                  </small>
                </td>
                <td className={styles.hideSmall}>
                  <StackedBar parts={outcomeParts(shares(c.outcomes))} label={`${t.knows}: ${c.name}`} />
                </td>
                <td className={styles.num}>{pct(c.active / Math.max(1, c.students))}</td>
                <td className={styles.hideSmall}>
                  <Sparkline values={c.weeks.map((w) => w.facts)} label={`${t.weeks}: ${c.name}`} />
                </td>
                <td className={`${styles.num} ${i === 0 ? styles.hot : ''}`}>{pct(c.stuck)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Legend
          parts={outcomeParts(
            shares(
              data.classes.reduce(
                (o, c) => ({ knows: o.knows + c.outcomes.knows, wrong: o.wrong + c.outcomes.wrong, untaught: o.untaught + c.outcomes.untaught }),
                { knows: 0, wrong: 0, untaught: 0 },
              ),
            ),
          )}
        />
      </section>

      <div className={styles.grid3}>
        <section className={styles.card}>
          <h2>{t.how}</h2>
          <div className={styles.row}>
            <Donut parts={howParts} centre={pct(how.pasted)} caption={t.pastedCentre} />
            <Legend parts={howParts} />
          </div>
        </section>
        {quiet && (
          <section className={styles.card}>
            <h2>{t.quiet}</h2>
            <Link href={`/escola/turmas/${quiet.id}`}>
              <b className={styles.code}>{quiet.name}</b>
            </Link>
            <p>{t.quietLine(quiet.active, quiet.students)}</p>
            <Sparkline values={quiet.weeks.map((w) => w.facts)} label={t.weeks} />
          </section>
        )}
        {data.school.staff_code && (
          <section className={styles.card}>
            <h2>{t.staff}</h2>
            <output className={styles.code} data-testid="staff-code">
              {data.school.staff_code}
            </output>
            <p>{t.staffLine}</p>
          </section>
        )}
        <NewClass schoolId={data.school.id} />
      </div>
    </EscolaShell>
  )
}
