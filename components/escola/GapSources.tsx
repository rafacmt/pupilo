'use client'

import { useEffect, useState } from 'react'
import type { GapSources as Gap } from '../../lib/gapSources'
import { useLocale, useText } from '../../lib/i18n'
import { siteName } from '../../lib/sources'
import { supabase } from '../../lib/supabase'
import styles from './GapSources.module.css'

const TEXT = {
  pt: {
    loading: 'Buscando fontes para as questões que a turma mais errou…',
    failed: 'As fontes não carregaram agora. Tente de novo mais tarde.',
    none: 'Nenhuma questão errada ainda.',
    question: (n: number) => `Questão ${n}`,
    missed: (missed: number, answered: number) => `${missed} de ${answered} pupilos não acertaram`,
    facts: 'O que foi ensinado aos pupilos que erraram',
    pupils: (n: number) => (n === 1 ? '1 pupilo' : `${n} pupilos`),
    noFacts: 'Nenhum fato ensinado fala disso: a turma pode não ter chegado a este ponto.',
    sources: 'Para levar à aula',
    noSources: 'Nenhuma fonte dos sites escolares fala disso.',
    note: 'Fontes de sites escolares, achadas pela pergunta e pelo assunto. Nenhum nome de aluno sai do Pupilo. Os alunos não veem esta parte.',
  },
  en: {
    loading: 'Finding sources for the questions the class missed most…',
    failed: "The sources didn't load right now. Try again later.",
    none: 'No question missed yet.',
    question: (n: number) => `Question ${n}`,
    missed: (missed: number, answered: number) => `${missed} of ${answered} pupils got it wrong`,
    facts: 'What the pupils who got it wrong were taught',
    pupils: (n: number) => (n === 1 ? '1 pupil' : `${n} pupils`),
    noFacts: 'No taught fact is about this: the class may not have reached this point.',
    sources: 'To bring to class',
    noSources: 'No page from the school sites is about this.',
    note: 'Pages from school sites, found by the question and the topic. No student name leaves Pupilo. Students do not see this part.',
  },
}

/**
 * For the teacher's panel: the questions the class missed most, the facts taught to the pupils that missed them, and
 * pages from trusted school sites to correct the idea in class. Students never see it, so it gives no answer to them.
 */
export function GapSources({ classId }: { classId: string }) {
  const t = useText(TEXT)
  const locale = useLocale()
  const [gaps, setGaps] = useState<Gap[] | 'loading' | 'failed'>('loading')

  useEffect(() => {
    const controller = new AbortController()
    setGaps('loading')
    Promise.resolve(supabase()?.auth.getSession())
      .then((session) => {
        const token = session?.data.session?.access_token
        if (!token) throw new Error('session')
        return fetch('/api/escola/sources', {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
          body: JSON.stringify({ classId, locale }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(70_000)]),
        })
      })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((body: { gaps: Gap[] }) => setGaps(body.gaps))
      .catch(() => !controller.signal.aborted && setGaps('failed'))
    return () => controller.abort()
  }, [classId, locale])

  if (gaps === 'loading')
    return (
      <p className="muted small" aria-live="polite">
        {t.loading}
      </p>
    )
  if (gaps === 'failed') return <p className="muted small">{t.failed}</p>
  if (!gaps.length) return <p className="muted small">{t.none}</p>

  return (
    <div className={styles.gaps}>
      {gaps.map((gap) => (
        <article key={`${gap.assignment_id}-${gap.question_no}`} className={styles.gap}>
          <header>
            <p className="muted small">
              {t.question(gap.question_no)} · {t.missed(gap.missed, gap.answered)}
            </p>
            <h3>{gap.question}</h3>
          </header>
          <section>
            <h4>{t.facts}</h4>
            {gap.facts.length ? (
              <ul className={styles.facts}>
                {gap.facts.map((fact) => (
                  <li key={fact.text}>
                    <q>{fact.text}</q> <span className="muted small">{t.pupils(fact.pupils)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">{t.noFacts}</p>
            )}
          </section>
          <section>
            <h4>{t.sources}</h4>
            {gap.sources.length ? (
              <ul className={styles.sources}>
                {gap.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer">
                      {source.title}
                    </a>
                    <span className="muted small"> · {siteName(source.url)}</span>
                    <p className="small">{source.snippet}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">{t.noSources}</p>
            )}
          </section>
        </article>
      ))}
      <p className="muted small">{t.note}</p>
    </div>
  )
}
