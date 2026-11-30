'use client'

import { useRouter } from 'next/navigation'
import type { CSSProperties } from 'react'
import { taught } from '../../lib/core/notebook'
import { usedFacts } from '../../lib/doubts'
import { teachAgain } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import { type QuestionStatus, summarise } from '../insights/summary'
import { QUESTIONS } from '../room/useExam'
import { Card, Empty } from '../shell/Card'
import styles from './ExamsPage.module.css'

const AUTHORS = { team: 'perguntas da equipe do Pupilo', model: 'perguntas escritas por IA', teacher: 'prova da turma' }
const dayLabel = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

const GROUPS: { status: QuestionStatus; title: string }[] = [
  { status: 'known', title: 'Já sabe' },
  { status: 'learned', title: 'Aprendeu depois' },
  { status: 'rejected', title: 'Resposta não aceita' },
  { status: 'open', title: 'Dúvidas abertas' },
]

/**
 * A pupil's exams, from what the record keeps: the score of each round, the open doubts and the examiners'
 * questions by what happened to them. Questions only: never an answer, an alternative or a criterion.
 */
export function ExamsPage({ id, openDoubt }: { id: string; openDoubt?: (question: string) => void }) {
  const [pupils, update] = usePupils()
  const router = useRouter()
  const pupil = pupils?.find((p) => p.id === id)
  if (!pupil) return null
  const insight = summarise([pupil]).pupils[0]
  const origin = pupil.from ?? pupil.id
  const family = (pupils ?? []).filter((p) => (p.from ?? p.id) === origin)
  const firstRound = (p: typeof pupil) => summarise([p]).pupils[0].history.find((a) => (a.round ?? 1) === 1 && !a.review)?.score
  const canAgain = Boolean(teachAgain(pupil, ''))
  const again = () => {
    const sibling = teachAgain(pupil, crypto.randomUUID())
    if (!sibling) return
    update((all) => [...all, sibling])
    router.push(`/pupils/${sibling.id}`)
  }

  if (!insight.history.length)
    return (
      <Empty
        icon={<Icon name="notebook" />}
        title="Ainda sem prova."
        text={
          taught(pupil.notebook).length
            ? `Na prova, os especialistas fazem 6 perguntas e ${pupil.name} responde só com o que está no caderno.`
            : `O caderno de ${pupil.name} está em branco. Ensine alguma coisa antes da prova.`
        }
      />
    )

  return (
    <>
      <Card title="Rodadas" count={insight.history.length} line="Repetir uma rodada não conta para o nível.">
        <ol className={styles.rounds}>
          {insight.history.map(({ round, score, review, day, author, predicted }, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the exams never reorder
            <li key={i}>
              <span className="small">{round ? (review ? `Repetição da rodada ${round}` : `Rodada ${round}`) : `Prova ${i + 1}`}</span>
              <span className={styles.bar} style={{ '--score': score / QUESTIONS } as CSSProperties} />
              <b className={styles.score}>
                {score} de {QUESTIONS}
              </b>
              <span className={`muted small ${styles.about}`}>
                {[
                  day && dayLabel(day),
                  author && AUTHORS[author],
                  review && 'mesmas perguntas, não conta para o nível',
                  predicted !== undefined && `Sua previsão: ${predicted}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ol>
      </Card>
      {(family.length > 1 || canAgain) && (
        <Card title="Ensinar de novo do zero" line="Cria outro pupilo do mesmo assunto, com o caderno em branco e a mesma prova, para você comparar as notas.">
          {family.length > 1 && (
            <ul className={styles.list}>
              {family.map((p) => {
                const score = firstRound(p)
                return (
                  <li key={p.id}>
                    {p.name} · {score === undefined ? 'ainda sem a rodada 1' : `rodada 1: ${score} de ${QUESTIONS}`}
                  </li>
                )
              })}
            </ul>
          )}
          {canAgain && (
            <div>
              <button type="button" className="quiet" onClick={again}>
                Ensinar de novo do zero
              </button>
            </div>
          )}
        </Card>
      )}
      <Card title="Dúvidas abertas" mark="var(--section-doubts)" count={pupil.doubts.length} line="Perguntas de prova que ainda esperam uma explicação.">
        {pupil.doubts.length ? (
          <ul className={styles.list}>
            {pupil.doubts.map((q) => {
              const asked = pupil.failed?.find((f) => f.question === q)
              return (
                <li key={q}>
                  {openDoubt ? (
                    <button type="button" className={styles.doubt} onClick={() => openDoubt(q)}>
                      {q}
                    </button>
                  ) : (
                    q
                  )}
                  {asked && <span className={`muted small ${styles.used}`}>{usedFacts(asked.marked, pupil.notebook)}</span>}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="muted">Nenhuma dúvida aberta. Uma rodada nova traz 6 perguntas diferentes sobre o mesmo assunto.</p>
        )}
      </Card>
      {GROUPS.some(({ status }) => insight.questions[status].length > 0) && (
        <Card title="Perguntas dos especialistas" mark="var(--section-exam)">
          <div className={styles.groups}>
            {GROUPS.map(
              ({ status, title }) =>
                insight.questions[status].length > 0 && (
                  <div key={status} className={styles.group} data-status={status}>
                    <h3>
                      {title} <span>{insight.questions[status].length}</span>
                    </h3>
                    <ul className={styles.list}>
                      {insight.questions[status].map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                ),
            )}
          </div>
        </Card>
      )}
    </>
  )
}
