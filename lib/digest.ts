import type { Locale } from './core/locale'

/** The part of Supabase's `class_overview` the e-mail summary reads. It holds no criterion and no right answer. */
export type ClassOverview = {
  class: { name: string; subject?: string | null; grade?: string | null }
  assignments: { id: string; topic: string }[]
  students: { facts: number; pasted: number; doubts: number; last_active: string; score: number; answered: number }[]
  gaps: { assignment_id: string; question: string | null; missed: number; answered: number }[]
}

export type Reason = 'low' | 'doubts' | 'pasted' | 'idle' | 'empty'

export type ClassDigest = {
  className: string
  subject: string
  students: number
  examined: number
  hasMisses: boolean
  gaps: { topic: string; question: string; missed: number; answered: number }[]
  /** How many students each reason applies to. Counts only: the e-mail never names a student. */
  flags: Record<Reason, number>
}

const GAPS = 3
const REASONS: Reason[] = ['low', 'doubts', 'pasted', 'idle', 'empty']
const IDLE_DAYS = 7

function reasonsOf(student: ClassOverview['students'][number], now: number): Reason[] {
  const reasons: Reason[] = []
  if (student.facts === 0) reasons.push('empty')
  if (student.answered > 0 && student.score / student.answered < 0.5) reasons.push('low')
  if (student.doubts >= 3) reasons.push('doubts')
  if (student.facts > 0 && student.pasted * 2 > student.facts) reasons.push('pasted')
  if (now - Date.parse(student.last_active) >= IDLE_DAYS * 86_400_000) reasons.push('idle')
  return reasons
}

/**
 * The summary of a class, in aggregate numbers only: the three questions it missed most, whatever order the gaps
 * come in, and how many students each reason for a look applies to. No student's name or own result is in it.
 */
export function digestOf(overview: ClassOverview, now = Date.now()): ClassDigest {
  const topics = new Map(overview.assignments.map((a) => [a.id, a.topic]))
  return {
    className: overview.class.name,
    subject: overview.class.subject ?? '',
    students: overview.students.length,
    hasMisses: overview.gaps.some((g) => g.missed > 0),
    gaps: overview.gaps
      .filter((g) => g.missed > 0 && g.question)
      .sort((a, b) => b.missed / b.answered - a.missed / a.answered)
      .slice(0, GAPS)
      .map((g) => ({ topic: topics.get(g.assignment_id) ?? '', question: g.question ?? '', missed: g.missed, answered: g.answered })),
    examined: overview.students.filter((s) => s.answered > 0).length,
    flags: Object.fromEntries(REASONS.map((reason) => [reason, overview.students.filter((s) => reasonsOf(s, now).includes(reason)).length])) as Record<
      Reason,
      number
    >,
  }
}

const TEXT = {
  pt: {
    subject: (d: ClassDigest) => `Resumo da turma ${d.className}`,
    intro: (d: ClassDigest) => `${d.students} ${d.students === 1 ? 'aluno' : 'alunos'}${d.subject ? ` · ${d.subject}` : ''}`,
    gaps: 'Perguntas que a turma mais errou',
    noExam: 'Ainda não há prova feita na turma.',
    noGaps: 'Os pupilos acertaram todas as perguntas das últimas provas.',
    noQuestionText: 'A turma errou perguntas, mas o texto delas não está disponível.',
    missed: (g: ClassDigest['gaps'][number]) => `${g.missed} de ${g.answered} pupilos não acertaram`,
    help: 'Quantos alunos pedem atenção',
    noHelp: 'Ninguém pede atenção agora.',
    count: (n: number) => `${n} ${n === 1 ? 'aluno' : 'alunos'}`,
    reasons: {
      low: 'o pupilo errou mais da metade das respostas nas rodadas mais recentes das tarefas',
      doubts: 'o pupilo tem 3 ou mais dúvidas abertas',
      pasted: 'mais da metade dos fatos foi colada',
      idle: 'sem aula há uma semana ou mais',
      empty: 'ainda não ensinou nada',
    } satisfies Record<Reason, string>,
    open: 'Abrir o painel da turma',
    note: 'Este resumo traz só números da turma: nenhum nome de aluno, nenhuma resposta, nenhum critério de prova. Os detalhes ficam no painel. Você recebeu porque pediu no painel do Pupilo.',
  },
  en: {
    subject: (d: ClassDigest) => `Class summary: ${d.className}`,
    intro: (d: ClassDigest) => `${d.students} ${d.students === 1 ? 'student' : 'students'}${d.subject ? ` · ${d.subject}` : ''}`,
    gaps: 'Questions the class missed most',
    noExam: 'No exam has been taken in this class yet.',
    noGaps: 'The pupils got every question of their latest exams right.',
    noQuestionText: 'The class missed questions, but their text is not available.',
    missed: (g: ClassDigest['gaps'][number]) => `${g.missed} of ${g.answered} pupils missed it`,
    help: 'How many students need a look',
    noHelp: 'Nobody needs a look right now.',
    count: (n: number) => `${n} ${n === 1 ? 'student' : 'students'}`,
    reasons: {
      low: 'the pupil missed more than half of its answers across the latest assignment rounds',
      doubts: 'the pupil has 3 or more open doubts',
      pasted: 'more than half of the facts were pasted',
      idle: 'no lesson for a week or more',
      empty: 'has not taught anything yet',
    } satisfies Record<Reason, string>,
    open: 'Open the class panel',
    note: 'This summary carries class numbers only: no student names, no answers, no exam criteria. The details stay in the panel. You received it because you asked for it in the Pupilo panel.',
  },
}

const escaped = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** The e-mail for a class summary, as a subject, HTML and plain text. Every class name and question is escaped. */
export function renderDigest(digest: ClassDigest, link: string, locale: Locale = 'pt'): { subject: string; html: string; text: string } {
  const t = TEXT[locale]
  const gapLines = digest.gaps.map((g) => ({ head: g.topic ? `${g.topic}: ${g.question}` : g.question, sub: t.missed(g) }))
  const helpLines = REASONS.filter((r) => digest.flags[r] > 0).map((r) => ({ head: t.count(digest.flags[r]), sub: t.reasons[r] }))
  const noGaps = digest.hasMisses ? t.noQuestionText : digest.examined ? t.noGaps : t.noExam
  const section = (title: string, lines: { head: string; sub: string }[], empty: string) =>
    `<h2 style="font-size:16px;margin:28px 0 8px">${escaped(title)}</h2>` +
    (lines.length
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lines
          .map(
            (l) =>
              `<tr><td style="padding:10px 0;border-top:1px solid #e6e1d8"><div style="font-weight:600">${escaped(l.head)}</div><div style="color:#6b645a;font-size:14px">${escaped(l.sub)}</div></td></tr>`,
          )
          .join('')}</table>`
      : `<p style="color:#6b645a">${escaped(empty)}</p>`)
  const html = `<!doctype html><html lang="${locale === 'pt' ? 'pt-BR' : 'en'}"><body style="margin:0;background:#f7f4ee;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#23201b"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;padding:28px"><tr><td><div style="font-size:14px;color:#6b645a">Pupilo</div><h1 style="font-size:22px;margin:4px 0">${escaped(t.subject(digest))}</h1><div style="color:#6b645a">${escaped(t.intro(digest))}</div>${section(t.gaps, gapLines, noGaps)}${section(t.help, helpLines, t.noHelp)}<p style="margin:28px 0 0"><a href="${escaped(link)}" style="display:inline-block;background:#23201b;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px">${escaped(t.open)}</a></p><p style="color:#6b645a;font-size:12px;margin-top:24px">${escaped(t.note)}</p></td></tr></table></td></tr></table></body></html>`
  const block = (title: string, lines: { head: string; sub: string }[], empty: string) =>
    [title, ...(lines.length ? lines.map((l) => `- ${l.head} (${l.sub})`) : [empty])].join('\n')
  const text = [
    t.subject(digest),
    t.intro(digest),
    '',
    block(t.gaps, gapLines, noGaps),
    '',
    block(t.help, helpLines, t.noHelp),
    '',
    `${t.open}: ${link}`,
    '',
    t.note,
  ].join('\n')
  return { subject: t.subject(digest).replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ''), html, text }
}
