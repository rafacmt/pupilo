'use client'

import { useState } from 'react'
import { ORIGIN_LABEL } from '../../lib/origin'
import { localDay } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { QUESTIONS } from '../room/useExam'
import styles from './ResultSheet.module.css'
import { sheetOf } from './sheet'

const AUTHORS = { team: 'perguntas da equipe do Pupilo', model: 'perguntas escritas por IA', teacher: 'prova da turma' }
const dayLabel = (day: string, year = false) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) })
}

/**
 * A sheet the student may print and hand to a teacher: the pupil's exams, the latest exam question by question,
 * the notebook and the open doubts. The name typed here stays on the open page only. It shows no criterion and
 * no answer, and it proves nothing beyond what this browser holds, which it says.
 */
export function ResultSheet({ id }: { id: string }) {
  const [pupils] = usePupils()
  const [person, setPerson] = useState('')
  const pupil = pupils?.find((p) => p.id === id)
  if (!pupil) return null
  const sheet = sheetOf(pupil)
  const name = person.trim()
  const lastRound = sheet.attempts.at(-1)?.round

  return (
    <div className={styles.page}>
      <p className={`muted ${styles.intro}`}>
        O caderno e as provas de {sheet.name} numa folha. Ela só sai deste navegador se você imprimir ou salvar e entregar.
      </p>
      <div className={styles.controls}>
        <label className={styles.field}>
          <span>Seu nome na folha (opcional)</span>
          <input value={person} onChange={(e) => setPerson(e.target.value)} maxLength={40} autoComplete="off" />
          <span className="muted small">Aparece só nesta folha. Não fica guardado.</span>
        </label>
        <div>
          <button type="button" className="primary" onClick={() => print()}>
            Imprimir
          </button>
        </div>
      </div>

      <article className={styles.sheet}>
        <header>
          <p className="muted small">Folha para o professor</p>
          <h2>
            Pupilo: {sheet.name} · Assunto: {sheet.topic}
          </h2>
          {name && <p>Aluno: {name}</p>}
          <p className="muted">Folha feita em {dayLabel(localDay(), true)}</p>
        </header>
        <p className={styles.note}>O pupilo guarda o que foi ensinado, certo ou errado. Ninguém corrigiu este caderno. Leia os fatos com o aluno.</p>

        <section>
          <h3>Provas</h3>
          {sheet.attempts.length ? (
            <table>
              <thead>
                <tr>
                  <th scope="col">Prova</th>
                  <th scope="col">Data</th>
                  <th scope="col">Nota</th>
                  <th scope="col">Previsão</th>
                  <th scope="col">Perguntas</th>
                </tr>
              </thead>
              <tbody>
                {sheet.attempts.map((a, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the exams never reorder
                  <tr key={i}>
                    <td>{a.round ? (a.review ? `Repetição da rodada ${a.round}` : `Rodada ${a.round}`) : `Prova ${i + 1}`}</td>
                    <td>{a.day ? dayLabel(a.day) : '—'}</td>
                    <td>
                      {a.score} de {QUESTIONS}
                    </td>
                    <td>{a.predicted ?? '—'}</td>
                    <td>{a.review ? 'as mesmas · não conta para o nível' : a.author ? AUTHORS[a.author] : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted">Ainda não há prova para mostrar. A folha sai só com o caderno.</p>
          )}
        </section>

        {sheet.questions.length > 0 && (
          <section>
            <h3>Perguntas da {lastRound ? `rodada ${lastRound}` : 'última prova'}</h3>
            <table>
              <thead>
                <tr>
                  <th scope="col">Pergunta</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Fatos</th>
                </tr>
              </thead>
              <tbody>
                {sheet.questions.map((q, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the questions keep the exam's order
                  <tr key={i}>
                    <td>{q.question}</td>
                    <td data-right={q.right || undefined}>{q.right ? 'Certo' : 'Errado'}</td>
                    <td>{q.facts.length ? `fatos usados: ${q.facts.join(', ')}` : 'nenhum fato usado'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section>
          <h3>
            Caderno · {sheet.facts.length} {sheet.facts.length === 1 ? 'fato' : 'fatos'}, com as palavras do aluno
          </h3>
          <ol>
            {sheet.facts.map((f) => (
              <li key={f.n} value={f.n}>
                {f.text} {f.how && <span className="muted">{ORIGIN_LABEL[f.how]}</span>}
                {f.prior && <span className="muted">já sabia</span>}
              </li>
            ))}
          </ol>
        </section>

        {sheet.doubts.length > 0 && (
          <section>
            <h3>Dúvidas abertas</h3>
            <ol>
              {sheet.doubts.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ol>
          </section>
        )}

        <p className="muted small">Folha montada no navegador do aluno. O Pupilo não verifica esta folha.</p>
      </article>
    </div>
  )
}
