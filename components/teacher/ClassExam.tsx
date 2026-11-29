'use client'

import { useState } from 'react'
import { post } from '../../lib/api'
import { Card } from '../shell/Card'
import { classLink } from './link'
import styles from './Teacher.module.css'

/**
 * For a teacher: writes and seals one exam for a topic and gives a link that carries it, so every student who
 * opens the link gets the same six questions in round 1. Nothing is stored, and the questions are not shown.
 */
export function ClassExam() {
  const [topic, setTopic] = useState('')
  const [link, setLink] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | 'copied'>('idle')

  async function create() {
    setState('busy')
    try {
      const { sealed } = await post<{ sealed: string }>('answer-key', { topic: topic.trim(), round: 1, previous: [] })
      setLink(classLink(location.origin, sealed, topic.trim()))
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <p className="muted">
        Todos que abrirem este link fazem a mesma prova na 1ª rodada. Nem você nem os alunos veem as respostas esperadas: elas ficam lacradas. Você pode ver as
        perguntas fazendo a prova você mesmo.
      </p>
      <Card title="Assunto">
        <form
          className={styles.row}
          onSubmit={(e) => {
            e.preventDefault()
            if (topic.trim()) create()
          }}
        >
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} aria-label="Assunto da prova" placeholder="Juros compostos" />
          <button type="submit" className="primary" disabled={!topic.trim() || state === 'busy'}>
            {state === 'busy' ? 'Criando…' : 'Criar a prova'}
          </button>
        </form>
        {state === 'failed' && (
          <p className="small" role="alert">
            Os especialistas se atrasaram. Tente de novo daqui a pouco.
          </p>
        )}
      </Card>
      {link && (
        <Card title="Link da turma" line={`${link.length} caracteres. Mande pelo grupo da turma ou por e-mail.`}>
          <input className={styles.link} value={link} readOnly aria-label="Link da turma" onFocus={(e) => e.target.select()} />
          <div>
            <button
              type="button"
              className="quiet"
              onClick={async () => {
                await navigator.clipboard.writeText(link)
                setState('copied')
              }}
            >
              {state === 'copied' ? 'Link copiado' : 'Copiar o link'}
            </button>
          </div>
        </Card>
      )}
    </>
  )
}
