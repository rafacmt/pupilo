'use client'

import { useState } from 'react'
import type { Locale } from '../../lib/core/locale'
import { useLocale, useText } from '../../lib/i18n'
import { originLabel } from '../../lib/origin'
import { localDay } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { BnccList } from '../bncc/BnccList'
import { QUESTIONS } from '../room/useExam'
import styles from './ResultSheet.module.css'
import { sheetOf } from './sheet'

const dayLabel = (day: string, locale: Locale, year = false) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) })
}

const TEXT = {
  pt: {
    authors: { team: 'perguntas da equipe do Pupilo', model: 'perguntas escritas por IA', teacher: 'prova da turma' },
    intro: (name: string) => `O caderno e as provas de ${name} numa folha. Nada é enviado: você imprime ou salva e entrega.`,
    yourName: 'Seu nome na folha (opcional)',
    onlyHere: 'Aparece só nesta folha. Não fica guardado.',
    print: 'Imprimir',
    sheet: 'Folha para o professor',
    heading: (name: string, topic: string) => `Pupilo: ${name} · Assunto: ${topic}`,
    student: (name: string) => `Aluno: ${name}`,
    made: (day: string) => `Folha feita em ${day}`,
    note: 'O pupilo guarda o que foi ensinado, certo ou errado. Ninguém corrigiu este caderno. Leia os fatos com o aluno.',
    exams: 'Provas',
    exam: 'Prova',
    date: 'Data',
    score: 'Nota',
    predicted: 'Previsão',
    questions: 'Perguntas',
    attempt: (round: number | null, review: boolean, i: number) => (round ? (review ? `Repetição da rodada ${round}` : `Rodada ${round}`) : `Prova ${i + 1}`),
    of: ' de ',
    same: 'as mesmas · não conta para o nível',
    noExam: 'Ainda não há prova para mostrar. A folha sai só com o caderno.',
    questionsOf: (round: number | null | undefined) => `Perguntas da ${round ? `rodada ${round}` : 'última prova'}`,
    question: 'Pergunta',
    result: 'Resultado',
    facts: 'Fatos',
    right: 'Certo',
    wrong: 'Errado',
    used: (facts: number[]) => (facts.length ? `fatos usados: ${facts.join(', ')}` : 'nenhum fato usado'),
    notebook: (n: number) => `Caderno · ${n} ${n === 1 ? 'fato' : 'fatos'}, com as palavras do aluno`,
    doubts: 'Dúvidas abertas',
    bncc: 'Habilidades da BNCC',
    bnccTopic: 'Do assunto',
    bnccGaps: 'Das perguntas erradas, para revisar',
    bnccNote: 'Texto oficial do MEC. O código vem das palavras do assunto e das perguntas, não de uma revisão do professor.',
    footer: 'Folha montada no navegador do aluno. O Pupilo não verifica esta folha.',
  },
  en: {
    authors: { team: 'questions by the Pupilo team', model: 'questions written by AI', teacher: 'class exam' },
    intro: (name: string) => `The notebook and exams of ${name} on one sheet. Nothing is sent: you print or save it and hand it in.`,
    yourName: 'Your name on the sheet (optional)',
    onlyHere: 'It shows only on this sheet. It is not stored.',
    print: 'Print',
    sheet: 'Teacher’s sheet',
    heading: (name: string, topic: string) => `Pupil: ${name} · Topic: ${topic}`,
    student: (name: string) => `Student: ${name}`,
    made: (day: string) => `Sheet made on ${day}`,
    note: 'The pupil keeps what was taught, right or wrong. Nobody corrected this notebook. Read the facts with the student.',
    exams: 'Exams',
    exam: 'Exam',
    date: 'Date',
    score: 'Score',
    predicted: 'Prediction',
    questions: 'Questions',
    attempt: (round: number | null, review: boolean, i: number) => (round ? (review ? `Review of round ${round}` : `Round ${round}`) : `Exam ${i + 1}`),
    of: ' of ',
    same: 'the same · does not count for the level',
    noExam: 'No exam to show yet. The sheet comes out with the notebook only.',
    questionsOf: (round: number | null | undefined) => `Questions of ${round ? `round ${round}` : 'the last exam'}`,
    question: 'Question',
    result: 'Result',
    facts: 'Facts',
    right: 'Right',
    wrong: 'Wrong',
    used: (facts: number[]) => (facts.length ? `facts used: ${facts.join(', ')}` : 'no fact used'),
    notebook: (n: number) => `Notebook · ${n} ${n === 1 ? 'fact' : 'facts'}, in the student’s words`,
    doubts: 'Open questions',
    bncc: 'BNCC skills',
    bnccTopic: 'Of the topic',
    bnccGaps: 'Of the questions missed, to review',
    bnccNote: "The MEC's official text, in Portuguese. The code comes from the words of the topic and the questions, not from a teacher's review.",
    footer: 'Sheet put together in the student’s browser. Pupilo does not check this sheet.',
  },
}

/**
 * A sheet the student may print and hand to a teacher: the pupil's exams, the latest exam question by question,
 * the notebook and the open doubts. The name typed here stays on the open page only. It shows no criterion and
 * no answer, and it proves nothing beyond what this browser holds, which it says.
 */
export function ResultSheet({ id }: { id: string }) {
  const [pupils] = usePupils()
  const [person, setPerson] = useState('')
  const locale = useLocale()
  const t = useText(TEXT)
  const pupil = pupils?.find((p) => p.id === id)
  if (!pupil) return null
  const sheet = sheetOf(pupil)
  const name = person.trim()
  const lastRound = sheet.attempts.at(-1)?.round

  return (
    <div className={styles.page}>
      <p className={`muted ${styles.intro}`}>{t.intro(sheet.name)}</p>
      <div className={styles.controls}>
        <label className={styles.field}>
          <span>{t.yourName}</span>
          <input value={person} onChange={(e) => setPerson(e.target.value)} maxLength={40} autoComplete="off" />
          <span className="muted small">{t.onlyHere}</span>
        </label>
        <div>
          <button type="button" className="primary" onClick={() => print()}>
            {t.print}
          </button>
        </div>
      </div>

      <article className={styles.sheet}>
        <header>
          <p className="muted small">{t.sheet}</p>
          <h2>{t.heading(sheet.name, sheet.topic)}</h2>
          {name && <p>{t.student(name)}</p>}
          <p className="muted">{t.made(dayLabel(localDay(), locale, true))}</p>
        </header>
        <p className={styles.note}>{t.note}</p>

        <section>
          <h3>{t.exams}</h3>
          {sheet.attempts.length ? (
            <table>
              <thead>
                <tr>
                  <th scope="col">{t.exam}</th>
                  <th scope="col">{t.date}</th>
                  <th scope="col">{t.score}</th>
                  <th scope="col">{t.predicted}</th>
                  <th scope="col">{t.questions}</th>
                </tr>
              </thead>
              <tbody>
                {sheet.attempts.map((a, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the exams never reorder
                  <tr key={i}>
                    <td>{t.attempt(a.round, a.review, i)}</td>
                    <td>{a.day ? dayLabel(a.day, locale) : '—'}</td>
                    <td>
                      {a.score}
                      {t.of}
                      {QUESTIONS}
                    </td>
                    <td>{a.predicted ?? '—'}</td>
                    <td>{a.review ? t.same : a.author ? t.authors[a.author] : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted">{t.noExam}</p>
          )}
        </section>

        {sheet.questions.length > 0 && (
          <section>
            <h3>{t.questionsOf(lastRound)}</h3>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t.question}</th>
                  <th scope="col">{t.result}</th>
                  <th scope="col">{t.facts}</th>
                </tr>
              </thead>
              <tbody>
                {sheet.questions.map((q, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the questions keep the exam's order
                  <tr key={i}>
                    <td>{q.question}</td>
                    <td data-right={q.right || undefined}>{q.right ? t.right : t.wrong}</td>
                    <td>{t.used(q.facts)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {(sheet.bncc.length > 0 || sheet.bnccGaps.length > 0) && (
          <section>
            <h3>{t.bncc}</h3>
            {sheet.bncc.length > 0 && (
              <>
                <p className="muted small">{t.bnccTopic}</p>
                <BnccList skills={sheet.bncc} />
              </>
            )}
            {sheet.bnccGaps.length > 0 && (
              <>
                <p className="muted small">{t.bnccGaps}</p>
                <BnccList skills={sheet.bnccGaps} />
              </>
            )}
            <p className="muted small">{t.bnccNote}</p>
          </section>
        )}

        <section>
          <h3>{t.notebook(sheet.facts.length)}</h3>
          <ol>
            {sheet.facts.map((f) => (
              <li key={f.n} value={f.n}>
                {f.text} {f.how && <span className="muted">{originLabel(f.how, locale)}</span>}
              </li>
            ))}
          </ol>
        </section>

        {sheet.doubts.length > 0 && (
          <section>
            <h3>{t.doubts}</h3>
            <ol>
              {sheet.doubts.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ol>
          </section>
        )}

        <p className="muted small">{t.footer}</p>
      </article>
    </div>
  )
}
