'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { COLORS, newPupil } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { Card } from '../shell/Card'
import { Page } from '../shell/Page'
import { readClassLink } from './link'
import styles from './Teacher.module.css'

/** What a student sees on opening a class link: the fixed topic and a name, then the lesson with the class's exam. */
export function ClassJoin() {
  const [exam, setExam] = useState<ReturnType<typeof readClassLink> | undefined>(undefined)
  useEffect(() => setExam(readClassLink(location.hash)), [])
  if (exam === undefined) return null
  return <div className={styles.alone}>{exam ? <Join exam={exam} /> : <NoExam />}</div>
}

function NoExam() {
  return (
    <Page title="Este link de prova está incompleto.">
      <p className="muted">Peça o link de novo e cole inteiro.</p>
      <div>
        <Link className="primary" href="/">
          Ir para a prateleira
        </Link>
      </div>
    </Page>
  )
}

function Join({ exam }: { exam: { sealed: string; topic: string } }) {
  const [, update] = usePupils()
  const router = useRouter()
  const [name, setName] = useState('')

  function start() {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)].name
    const pupil = { ...newPupil(crypto.randomUUID(), name.trim(), exam.topic, color), sealed: exam.sealed, round: 1, author: 'teacher' as const }
    update((all) => [...all, pupil])
    router.replace(`/pupils/${pupil.id}`)
  }

  return (
    <Page title={exam.topic} line="Prova da turma: as mesmas 6 perguntas para todos que abriram o link.">
      <p className="muted">
        Este link traz uma prova da turma sobre {exam.topic}. Você cria um pupilo, ensina o assunto e ele faz a mesma prova que os outros.
      </p>
      <p className="muted small">Assunto: {exam.topic}. Veio do link e não dá para trocar.</p>
      <Card title="Dê um nome ao seu pupilo" line="Ele começa sem saber nada. Tudo o que souber, vai ter aprendido com você.">
        <form
          className={styles.row}
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) start()
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} aria-label="Nome do pupilo" placeholder="Um nome curto" />
          <button type="submit" className="primary" disabled={!name.trim()}>
            Começar
          </button>
        </form>
      </Card>
    </Page>
  )
}
