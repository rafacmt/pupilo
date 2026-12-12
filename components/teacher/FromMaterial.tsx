'use client'

import { useEffect, useRef, useState } from 'react'
import { post } from '../../lib/api'
import { useText } from '../../lib/i18n'
import type { Problem } from '../../lib/material'
import { isObscene } from '../../lib/topic'
import { Card } from '../shell/Card'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import styles from './Teacher.module.css'

/** An exam written from a teacher's material: its topic, the sealed exam and the questions' text, never a criterion. */
export type MaterialExam = { url: string; topic: string; sealed: string; questions: string[] }

type Read = { title: string; words: number; pdf: boolean; topic: string }

const TEXT = {
  pt: {
    title: 'Do seu material',
    intro: 'Cole o link de uma página ou de um PDF que você usa na aula. As perguntas saem só dele.',
    link: 'Link do material',
    sharing: 'O link completo vai para o Firecrawl, inclusive o que vem depois de “?”. Não cole links com dados de alunos ou códigos de acesso.',
    placeholder: 'https://… ou um PDF',
    read: 'Ler o material',
    reading: 'Lendo…',
    readOf: (title: string, words: number, pdf: boolean) => `Lido: ${title} · ${pdf ? 'PDF, ' : ''}${words.toLocaleString('pt-BR')} palavras`,
    topic: 'Assunto da prova',
    create: 'Criar a prova do material',
    creating: 'Escrevendo as 6 perguntas…',
    refused: 'Escolha outro assunto para a prova.',
    failed: 'Não deu para terminar agora. Tente de novo.',
    problems: {
      url: 'Este link não pode ser lido. Use um endereço público que comece com http:// ou https://.',
      unreachable: 'Não deu para abrir esta página. Confira se ela abre sem login.',
      short: 'Esta página tem pouco texto para uma prova. Tente um link com o conteúdo da aula.',
      large: 'Este material é grande demais. Tente um link com menos conteúdo.',
      refused: 'Não foi possível verificar se a página está livre de instruções escondidas para a IA. Ela não foi usada.',
      slow: 'A página demorou demais para abrir. Tente de novo ou use outro link.',
      busy: 'A leitura de links está ocupada agora. Tente de novo em um minuto.',
    } satisfies Record<Problem, string>,
    note: 'O texto do material serve só para escrever a prova. O pupilo nunca o lê: ele só sabe o que o aluno ensinar.',
  },
  en: {
    title: 'From your material',
    intro: 'Paste the link to a page or a PDF you use in class. The questions come only from it.',
    link: 'Material link',
    sharing: "The full link goes to Firecrawl, including any query parameters. Don't paste links with student data or access tokens.",
    placeholder: 'https://… or a PDF',
    read: 'Read the material',
    reading: 'Reading…',
    readOf: (title: string, words: number, pdf: boolean) => `Read: ${title} · ${pdf ? 'PDF, ' : ''}${words.toLocaleString('en-US')} words`,
    topic: 'Exam topic',
    create: 'Create the exam from the material',
    creating: 'Writing the 6 questions…',
    refused: 'Choose another topic for the exam.',
    failed: "Couldn't finish right now. Try again.",
    problems: {
      url: "This link can't be read. Use a public address that starts with http:// or https://.",
      unreachable: "Couldn't open this page. Check that it opens without signing in.",
      short: 'This page has too little text for an exam. Try a link with the lesson content.',
      large: 'This material is too large. Try a link with less content.',
      refused: 'We could not verify that the page is free of hidden instructions for the AI. It was not used.',
      slow: 'The page took too long to open. Try again or use another link.',
      busy: 'Reading links is busy right now. Try again in a minute.',
    } satisfies Record<Problem, string>,
    note: 'The material is used only to write the exam. The pupil never reads it: it only knows what the student teaches.',
  },
}

/**
 * For a teacher: reads a page or a PDF by its link, suggests the topic, and writes and seals an exam whose
 * questions come from that material. Hands the result to `onReady`; it shows no question and no criterion.
 */
export function FromMaterial({ onReady }: { onReady: (exam: MaterialExam) => void }) {
  const [url, setUrl] = useState('')
  const [read, setRead] = useState<Read & { url: string }>()
  const [topic, setTopic] = useState('')
  const [state, setState] = useState<'idle' | 'reading' | 'creating' | 'failed' | Problem>('idle')
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const t = useText(TEXT)
  const busy = state === 'reading' || state === 'creating'

  async function run<T extends Read | Omit<MaterialExam, 'url'>>(
    activity: 'reading' | 'creating',
    work: (signal: AbortSignal) => Promise<T | { problem: Problem }>,
    done: (answer: T) => void,
  ) {
    if (pending.current) return
    const request = new AbortController()
    pending.current = request
    const { signal } = request
    setState(activity)
    try {
      const answer = await work(signal)
      if (signal.aborted) return
      if ('problem' in answer) return setState(answer.problem)
      setState('idle')
      done(answer)
    } catch {
      if (!signal.aborted) setState('failed')
    } finally {
      if (pending.current === request) pending.current = null
    }
  }

  function readLink() {
    if (pending.current) return
    const link = url.trim()
    setRead(undefined)
    return run(
      'reading',
      (signal) => post<Read | { problem: Problem }>('material', { url: link }, signal),
      (answer) => {
        setRead({ ...answer, url: link })
        setTopic(answer.topic)
      },
    )
  }

  function create() {
    if (!read) return
    return run(
      'creating',
      (signal) => post<Omit<MaterialExam, 'url'> | { problem: Problem }>('assignment', { url: read.url, topic: topic.trim() }, signal),
      (answer) => onReady({ ...answer, url: read.url }),
    )
  }

  const message = state === 'failed' ? t.failed : state in t.problems ? t.problems[state as Problem] : ''

  return (
    <Card title={t.title} line={t.intro}>
      <form
        className={`${styles.row} ${styles.materialRow}`}
        onSubmit={(e) => {
          e.preventDefault()
          if (url.trim()) readLink()
        }}
      >
        <Field
          label={t.link}
          hideLabel
          hint={t.sharing}
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => {
            pending.current?.abort()
            pending.current = null
            setUrl(e.target.value)
            setRead(undefined)
            setState('idle')
          }}
          maxLength={2000}
          placeholder={t.placeholder}
        />
        <Button type="submit" variant={read ? 'quiet' : 'primary'} disabled={!url.trim() || busy}>
          {state === 'reading' ? t.reading : t.read}
        </Button>
      </form>
      {read && (
        <>
          <p className="small" role="status">
            {t.readOf(read.title, read.words, read.pdf)}
          </p>
          <form
            className={styles.row}
            onSubmit={(e) => {
              e.preventDefault()
              if (topic.trim() && !isObscene(topic)) create()
            }}
          >
            <Field label={t.topic} hideLabel value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} />
            <Button type="submit" variant="primary" disabled={!topic.trim() || isObscene(topic) || busy}>
              {state === 'creating' ? t.creating : t.create}
            </Button>
          </form>
          {isObscene(topic) && (
            <p className="small" role="alert">
              {t.refused}
            </p>
          )}
        </>
      )}
      {message && (
        <p className="small" role="alert">
          {message}
        </p>
      )}
      <p className="small muted">{t.note}</p>
    </Card>
  )
}
