'use client'

import { useCallback, useEffect, useState } from 'react'
import { attention, type ClassOverview, type ClassStudent, cumulative, howShares, missRate, shares, worstFirst } from '../../lib/escola'
import { useLocale, useText } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { Button } from '../ui/Button'
import { AreaChart, Columns, Donut, Gauge, Legend, type Part, StackedBar } from './charts'
import styles from './Escola.module.css'
import { EscolaShell } from './EscolaShell'
import { Roster } from './Roster'

const TEXT = {
  pt: {
    loading: 'Abrindo a turma…',
    denied: 'Só o professor da turma ou a coordenação da escola veem este painel.',
    failed: 'Não deu para abrir o painel da turma.',
    retry: 'Tentar de novo',
    school: 'Escola',
    cls: 'Turma',
    line: (s: number, topic: string) => `${s} alunos · tarefa: ${topic}`,
    refresh: 'Atualizar',
    code: 'Código da turma',
    codeLine:
      'Turma de demonstração: qualquer pessoa entra em usepupilo.com/class com este código e o primeiro nome. Numa turma real, cada aluno recebe o próprio código.',
    active: 'Ensinaram em 7 dias',
    facts: 'Fatos ensinados',
    doubts: 'Dúvidas abertas',
    exams: 'Provas dos pupilos',
    chart: 'Fatos ensinados nas últimas 8 semanas',
    now: (n: number) => `Agora · ${n} fatos`,
    attention: 'Pedem sua atenção',
    pastes: 'Cola mais do que explica',
    pastesLine: (s: ClassStudent) => `${s.pasted} de ${s.facts} fatos foram colados de textos.`,
    rising: 'Está avançando',
    risingLine: (s: ClassStudent) => `O pupilo acertou ${s.score} de ${s.answered} na última prova, com ${s.facts} fatos ensinados.`,
    idle: 'Parou de ensinar',
    idleLine: (s: ClassStudent, d: number) => `Não ensina há ${d} dias e tem ${s.doubts} dúvidas abertas.`,
    stuck: 'A turma trava aqui',
    stuckLine: '% de pupilos que não acertaram cada pergunta. Só a pergunta, nunca o gabarito.',
    mean: 'média',
    worst: (m: number, a: number, u: number) => `${m} de ${a} pupilos não acertaram · ${u} disseram que não aprenderam isso`,
    knows: 'O que a turma sabe',
    knowsCaption: 'das respostas, os pupilos acertaram',
    sabe: 'O pupilo sabe',
    errado: 'Ensinou errado',
    naoEnsinou: 'Ainda não ensinou',
    how: 'Como a turma ensina',
    typed: 'Escreveu',
    spoken: 'Falou',
    pasted: 'Colou',
    drawn: 'Desenhou',
    pastedCentre: 'colados',
    students: 'Alunos',
    totalsOnly: 'Só o professor da turma vê cada aluno. A coordenação vê os totais.',
    name: 'Nome',
    score: 'Última prova',
    noExam: 'sem prova',
    reasons: { pasted: 'colou mais da metade', idle: '7 dias sem aula', overconfident: 'previu mais do que tirou' },
    fictional: 'fictício',
  },
  en: {
    loading: 'Opening the class…',
    denied: "Only the class's teacher or the school's coordination see this panel.",
    failed: "Couldn't open the class panel.",
    retry: 'Try again',
    school: 'School',
    cls: 'Class',
    line: (s: number, topic: string) => `${s} students · task: ${topic}`,
    refresh: 'Refresh',
    code: 'Class code',
    codeLine: 'Demo class: anyone joins at usepupilo.com/class with this code and a first name. In a real class, each student gets their own code.',
    active: 'Taught in 7 days',
    facts: 'Facts taught',
    doubts: 'Open doubts',
    exams: "Pupils' exams",
    chart: 'Facts taught in the last 8 weeks',
    now: (n: number) => `Now · ${n} facts`,
    attention: 'Need your attention',
    pastes: 'Pastes more than explains',
    pastesLine: (s: ClassStudent) => `${s.pasted} of ${s.facts} facts were pasted from texts.`,
    rising: 'Moving ahead',
    risingLine: (s: ClassStudent) => `The pupil got ${s.score} of ${s.answered} in the last exam, with ${s.facts} facts taught.`,
    idle: 'Stopped teaching',
    idleLine: (s: ClassStudent, d: number) => `Hasn't taught in ${d} days and has ${s.doubts} open doubts.`,
    stuck: 'Where the class gets stuck',
    stuckLine: '% of pupils that missed each question. Only the question, never the answer key.',
    mean: 'mean',
    worst: (m: number, a: number, u: number) => `${m} of ${a} pupils missed it · ${u} said they were never taught it`,
    knows: 'What the class knows',
    knowsCaption: 'of the answers, the pupils got right',
    sabe: 'The pupil knows',
    errado: 'Taught wrong',
    naoEnsinou: 'Not taught yet',
    how: 'How the class teaches',
    typed: 'Typed',
    spoken: 'Spoke',
    pasted: 'Pasted',
    drawn: 'Drew',
    pastedCentre: 'pasted',
    students: 'Students',
    totalsOnly: "Only the class's teacher sees each student. The coordination sees the totals.",
    name: 'Name',
    score: 'Last exam',
    noExam: 'no exam',
    reasons: { pasted: 'pasted over half', idle: '7 days without a lesson', overconfident: 'predicted more than scored' },
    fictional: 'fictional',
  },
}

const DAY = 24 * 60 * 60 * 1000
const pct = (v: number) => `${Math.round(v * 100)}%`

/** The class panel: numbers, facts per week, who needs attention, where the class gets stuck, and each student. */
export function ClassDashboard({ id }: { id: string }) {
  const t = useText(TEXT)
  const locale = useLocale()
  const [data, setData] = useState<ClassOverview | null | 'denied' | 'failed'>(null)
  const [now, setNow] = useState(0)

  const load = useCallback(async () => {
    setData(null)
    try {
      const db = supabase()
      if (!db) return setData('failed')
      const { data, error } = await db.rpc('class_overview', { p_class: id })
      if (error?.code === '42501') return setData('denied')
      if (error || !data) return setData('failed')
      setNow(Date.now())
      setData(data as ClassOverview)
    } catch {
      setData('failed')
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (data === null || typeof data === 'string')
    return (
      <EscolaShell>
        <p className={styles.muted} role={data ? 'alert' : 'status'}>
          {data ? t[data] : t.loading}
        </p>
        {data === 'failed' && (
          <Button variant="quiet" onClick={load}>
            {t.retry}
          </Button>
        )}
      </EscolaShell>
    )

  const { students } = data
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: '2-digit' })
  const totals = cumulative(data.weeks)
  const gaps = [...data.gaps].sort((a, b) => a.question_no - b.question_no)
  const worst = worstFirst(data.gaps)[0]
  const o = shares(data.outcomes)
  const outcomeParts: Part[] = [
    { value: o.knows, color: 'var(--success)', label: t.sabe },
    { value: o.wrong, color: 'var(--danger)', label: t.errado },
    { value: o.untaught, color: 'var(--subtle)', label: t.naoEnsinou },
  ]
  const how = howShares(data.how)
  const howParts: Part[] = [
    { value: how.pasted, color: 'var(--danger)', label: t.pasted },
    { value: how.spoken, color: 'var(--ink)', label: t.spoken },
    { value: how.typed, color: 'var(--muted)', label: t.typed },
    { value: how.drawn, color: 'var(--primary)', label: t.drawn },
  ]
  const idleDays = (s: ClassStudent) => Math.floor((now - Date.parse(s.last_active)) / DAY)
  const paster = [...students]
    .filter((s) => attention(s, now).includes('pasted'))
    .sort((a, b) => b.pasted / Math.max(1, b.facts) - a.pasted / Math.max(1, a.facts))[0]
  const rising = [...students].filter((s) => s.answered > 0).sort((a, b) => b.score - a.score || b.facts - a.facts)[0]
  const idle = [...students].filter((s) => attention(s, now).includes('idle')).sort((a, b) => idleDays(b) - idleDays(a))[0]
  const topic = data.assignments.map((a) => a.topic).join(' · ')

  return (
    <EscolaShell
      crumbs={[...(data.class.school_id ? [{ label: t.school, value: '←', href: '/escola' }] : []), { label: t.cls, value: data.class.name }]}
      me={
        <Button variant="quiet" onClick={load}>
          {t.refresh}
        </Button>
      }
    >
      <section className={styles.hello}>
        <h1>
          {data.class.name} · {data.class.subject}
        </h1>
        <p>{t.line(data.totals.students, topic)}</p>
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

      {data.class.is_demo && (
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{t.code}</h2>
            <p>{t.codeLine}</p>
          </div>
          <output className={styles.code} data-testid="join-code">
            {data.class.join_code}
          </output>
        </section>
      )}

      <Roster classId={data.class.id} onChange={load} />

      {(paster || rising || idle) && (
        <section className={styles.stack}>
          <h2>{t.attention}</h2>
          <div className={styles.grid3}>
            {paster && (
              <article className={styles.card}>
                <span className={styles.tag}>
                  <i style={{ background: 'var(--pupil-yellow)' }} />
                  {t.pastes}
                </span>
                <b>{paster.name}</b>
                <p>{t.pastesLine(paster)}</p>
              </article>
            )}
            {rising && (
              <article className={styles.card}>
                <span className={styles.tag}>
                  <i style={{ background: 'var(--success)' }} />
                  {t.rising}
                </span>
                <b>{rising.name}</b>
                <p>{t.risingLine(rising)}</p>
              </article>
            )}
            {idle && (
              <article className={styles.card}>
                <span className={styles.tag}>
                  <i style={{ background: 'var(--danger)' }} />
                  {t.idle}
                </span>
                <b>{idle.name}</b>
                <p>{t.idleLine(idle, idleDays(idle))}</p>
              </article>
            )}
          </div>
        </section>
      )}

      <div className={styles.grid2}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{t.stuck}</h2>
            <p>{t.stuckLine}</p>
          </div>
          {gaps.length > 0 && (
            <Columns
              items={gaps.map((g) => ({ id: `${g.assignment_id}:${g.question_no}`, value: missRate(g), label: String(g.question_no) }))}
              label={t.stuck}
              mean={t.mean}
            />
          )}
          {worst && (
            <blockquote className={styles.quote}>
              <p>{worst.question ?? `#${worst.question_no}`}</p>
              <small>{t.worst(worst.missed, worst.answered, worst.untaught)}</small>
            </blockquote>
          )}
        </section>
        <section className={styles.panel}>
          <h2>{t.knows}</h2>
          <Gauge value={o.knows} caption={t.knowsCaption} />
          <StackedBar parts={outcomeParts} label={t.knows} />
          <Legend parts={outcomeParts} />
        </section>
      </div>

      <div className={styles.grid2}>
        <section className={styles.panel}>
          <h2>{t.how}</h2>
          <div className={styles.row}>
            <Donut parts={howParts} centre={pct(how.pasted)} caption={t.pastedCentre} />
            <Legend parts={howParts} />
          </div>
        </section>
        <section className={styles.panel}>
          <h2>{t.students}</h2>
          {students.length === 0 && data.totals.students > 0 && <p className={styles.muted}>{t.totalsOnly}</p>}
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t.name}</th>
                <th className={styles.num}>{t.facts}</th>
                <th className={styles.num}>{t.score}</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.member_id}>
                  <td>
                    {s.name}
                    <small>{[...attention(s, now).map((r) => t.reasons[r]), ...(s.demo && data.class.is_demo ? [t.fictional] : [])].join(' · ')}</small>
                  </td>
                  <td className={styles.num}>{s.facts}</td>
                  <td className={styles.num}>{s.answered ? `${s.score}/${s.answered}` : t.noExam}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </EscolaShell>
  )
}
