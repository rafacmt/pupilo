'use client'

import { useRouter } from 'next/navigation'
import type { CSSProperties } from 'react'
import { taught } from '../../lib/core/notebook'
import { usedFacts } from '../../lib/doubts'
import { useLocale } from '../../lib/i18n'
import { teachAgain } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { Icon } from '../icons'
import { type QuestionStatus, summarise } from '../insights/summary'
import { QUESTIONS } from '../room/useExam'
import { Card, Empty } from '../shell/Card'
import { Button } from '../ui/Button'
import styles from './ExamsPage.module.css'

const dayLabel = (day: string, locale: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

const GROUPS: QuestionStatus[] = ['known', 'learned', 'rejected', 'open']

const TEXT = {
  pt: {
    date: 'pt-BR',
    authors: { team: 'perguntas da equipe do Pupilo', model: 'perguntas escritas por IA', teacher: 'prova da turma' },
    groups: { known: 'Já sabe', learned: 'Aprendeu depois', rejected: 'Resposta não aceita', open: 'Dúvidas abertas' } as Record<QuestionStatus, string>,
    none: 'Ainda sem prova.',
    noneLine: (name: string) => `Na prova, os especialistas fazem 6 perguntas e ${name} responde só com o que está no caderno.`,
    blank: (name: string) => `O caderno de ${name} está em branco. Ensine alguma coisa antes da prova.`,
    rounds: 'Rodadas',
    roundsLine: 'Repetir uma rodada não conta para o nível.',
    round: (round: number | null | undefined, review: boolean | undefined, i: number) =>
      round ? (review ? `Repetição da rodada ${round}` : `Rodada ${round}`) : `Prova ${i + 1}`,
    score: (score: number, total: number) => `${score} de ${total}`,
    review: 'mesmas perguntas, não conta para o nível',
    predicted: (n: number) => `Sua previsão: ${n}`,
    again: 'Ensinar de novo do zero',
    againLine: 'Cria outro pupilo do mesmo assunto, com o caderno em branco e a mesma prova, para você comparar as notas.',
    firstRound: (score: number | undefined, total: number) => (score === undefined ? 'ainda sem a rodada 1' : `rodada 1: ${score} de ${total}`),
    doubts: 'Dúvidas abertas',
    doubtsLine: 'Perguntas de prova que ainda esperam uma explicação.',
    noDoubts: 'Nenhuma dúvida aberta. Uma rodada nova traz 6 perguntas diferentes sobre o mesmo assunto.',
    questions: 'Perguntas dos especialistas',
  },
  en: {
    date: 'en-US',
    authors: { team: 'questions by the Pupilo team', model: 'questions written by AI', teacher: 'class exam' },
    groups: { known: 'Already knows', learned: 'Learned later', rejected: 'Answer not accepted', open: 'Open questions' },
    none: 'No exam yet.',
    noneLine: (name: string) => `In the exam, the experts ask 6 questions and ${name} answers only with what is in the notebook.`,
    blank: (name: string) => `${name}'s notebook is blank. Teach something before the exam.`,
    rounds: 'Rounds',
    roundsLine: "Repeating a round doesn't count toward the level.",
    round: (round: number | null | undefined, review: boolean | undefined, i: number) =>
      round ? (review ? `Review of round ${round}` : `Round ${round}`) : `Exam ${i + 1}`,
    score: (score: number, total: number) => `${score} of ${total}`,
    review: "same questions, doesn't count toward the level",
    predicted: (n: number) => `Your guess: ${n}`,
    again: 'Teach again from scratch',
    againLine: 'Makes another pupil on the same topic, with a blank notebook and the same exam, so you can compare the scores.',
    firstRound: (score: number | undefined, total: number) => (score === undefined ? 'no round 1 yet' : `round 1: ${score} of ${total}`),
    doubts: 'Open questions',
    doubtsLine: 'Exam questions still waiting for an explanation.',
    noDoubts: 'No open questions. A new round brings 6 different questions on the same topic.',
    questions: "The experts' questions",
  },
}

/**
 * A pupil's exams, from what the record keeps: the score of each round, the open doubts and the examiners'
 * questions by what happened to them. Questions only: never an answer, an alternative or a criterion.
 */
export function ExamsPage({ id, openDoubt }: { id: string; openDoubt?: (question: string) => void }) {
  const [pupils, update] = usePupils()
  const router = useRouter()
  const locale = useLocale()
  const t = TEXT[locale]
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
    return <Empty icon={<Icon name="notebook" />} title={t.none} text={taught(pupil.notebook).length ? t.noneLine(pupil.name) : t.blank(pupil.name)} />

  return (
    <>
      <Card title={t.rounds} count={insight.history.length} line={t.roundsLine}>
        <ol className={styles.rounds}>
          {insight.history.map(({ round, score, review, day, author, predicted }, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the exams never reorder
            <li key={i}>
              <span className="small">{t.round(round, review, i)}</span>
              <span className={styles.bar} style={{ '--score': score / QUESTIONS } as CSSProperties} />
              <b className={styles.score}>{t.score(score, QUESTIONS)}</b>
              <span className={`muted small ${styles.about}`}>
                {[day && dayLabel(day, t.date), author && t.authors[author], review && t.review, predicted !== undefined && t.predicted(predicted)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ol>
      </Card>
      {(family.length > 1 || canAgain) && (
        <Card title={t.again} line={t.againLine}>
          {family.length > 1 && (
            <ul className={styles.list}>
              {family.map((p) => {
                const score = firstRound(p)
                return (
                  <li key={p.id}>
                    {p.name} · {t.firstRound(score, QUESTIONS)}
                  </li>
                )
              })}
            </ul>
          )}
          {canAgain && (
            <div>
              <Button variant="quiet" onClick={again}>
                {t.again}
              </Button>
            </div>
          )}
        </Card>
      )}
      <Card title={t.doubts} mark="var(--section-doubts)" count={pupil.doubts.length} line={t.doubtsLine}>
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
                  {asked && <span className={`muted small ${styles.used}`}>{usedFacts(asked.marked, pupil.notebook, locale)}</span>}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="muted">{t.noDoubts}</p>
        )}
      </Card>
      {GROUPS.some((status) => insight.questions[status].length > 0) && (
        <Card title={t.questions} mark="var(--section-exam)">
          <div className={styles.groups}>
            {GROUPS.map(
              (status) =>
                insight.questions[status].length > 0 && (
                  <div key={status} className={styles.group} data-status={status}>
                    <h3>
                      {t.groups[status]} <span>{insight.questions[status].length}</span>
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
