'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useText } from '../../lib/i18n'
import { COLORS, newPupil } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { CodeJoin } from '../escola/CodeJoin'
import { Card } from '../shell/Card'
import { Page } from '../shell/Page'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { readClassLink } from './link'
import styles from './Teacher.module.css'

const TEXT = {
  pt: {
    exam: 'Prova da turma',
    broken: 'Este link de prova está incompleto.',
    again: 'Peça o link de novo e cole inteiro.',
    shelf: 'Ir para a prateleira',
    line: 'Prova da turma: as mesmas 6 perguntas para todos que abriram o link.',
    intro: (topic: string) => `Prova da turma sobre ${topic}. Você cria um pupilo, ensina e ele faz a mesma prova que os colegas.`,
    fixed: (topic: string) => `Assunto: ${topic}. Veio do link e não dá para trocar.`,
    name: 'Dê um nome ao seu pupilo',
    nameLine: 'Ele começa sem saber nada e aprende só com você.',
    pupilName: 'Nome do pupilo',
    placeholder: 'Um nome curto',
    start: 'Começar',
  },
  en: {
    exam: 'Class exam',
    broken: 'This exam link is incomplete.',
    again: 'Ask for the link again and paste all of it.',
    shelf: 'Go to the shelf',
    line: 'Class exam: the same 6 questions for everyone who opened the link.',
    intro: (topic: string) => `Class exam on ${topic}. You create a pupil, teach it, and it takes the same exam as your classmates.`,
    fixed: (topic: string) => `Topic: ${topic}. It came from the link and can't be changed.`,
    name: 'Give your pupil a name',
    nameLine: 'It starts knowing nothing and learns only from you.',
    pupilName: "Pupil's name",
    placeholder: 'A short name',
    start: 'Start',
  },
}

/**
 * What a student sees on opening a class link: the fixed topic and a name, then the lesson with the class's exam.
 * With no link at all, the way into a Pupilo Escola class by its code.
 */
export function ClassJoin() {
  const [exam, setExam] = useState<ReturnType<typeof readClassLink> | undefined>(undefined)
  useEffect(() => {
    const read = () => setExam(readClassLink(location.hash))
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  if (exam === undefined) return null
  if (exam === null && !location.hash)
    return (
      <div className={styles.alone}>
        <CodeJoin />
      </div>
    )
  return <div className={styles.alone}>{exam ? <Join exam={exam} /> : <NoExam />}</div>
}

function NoExam() {
  const t = useText(TEXT)
  return (
    <Page title={t.broken}>
      <p className="muted">{t.again}</p>
      <div>
        <Link className="primary" href="/app">
          {t.shelf}
        </Link>
      </div>
    </Page>
  )
}

function Join({ exam }: { exam: { sealed: string; topic: string } }) {
  const [, update] = usePupils()
  const router = useRouter()
  const [name, setName] = useState('')
  const t = useText(TEXT)

  function start() {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)].name
    const pupil = { ...newPupil(crypto.randomUUID(), name.trim(), exam.topic, color), sealed: exam.sealed, round: 1, author: 'teacher' as const }
    update((all) => [...all, pupil])
    router.replace(`/pupils/${pupil.id}`)
  }

  return (
    <Page title={exam.topic} tabTitle={`${t.exam} · ${exam.topic}`} line={t.line}>
      <p className="muted">{t.intro(exam.topic)}</p>
      <p className="muted small">{t.fixed(exam.topic)}</p>
      <Card title={t.name} line={t.nameLine}>
        <form
          className={styles.row}
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) start()
          }}
        >
          <Field label={t.pupilName} hideLabel value={name} onChange={(e) => setName(e.target.value)} maxLength={16} placeholder={t.placeholder} />
          <Button variant="primary" type="submit" disabled={!name.trim()}>
            {t.start}
          </Button>
        </form>
      </Card>
    </Page>
  )
}
