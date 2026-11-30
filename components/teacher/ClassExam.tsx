'use client'

import { useState } from 'react'
import { post } from '../../lib/api'
import { authorOf } from '../../lib/pupils'
import { isObscene } from '../../lib/topic'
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
  const [made, setMade] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | 'copied'>('idle')

  async function create() {
    setState('busy')
    try {
      const { sealed } = await post<{ sealed: string }>('answer-key', { topic: topic.trim(), round: 1, previous: [] })
      setLink(classLink(location.origin, sealed, topic.trim()))
      setMade(topic.trim())
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <p className="muted">Um link que dá as mesmas 6 perguntas a todos que abrirem.</p>
      <Card title="Assunto">
        <form
          className={styles.row}
          onSubmit={(e) => {
            e.preventDefault()
            if (topic.trim() && !isObscene(topic)) create()
          }}
        >
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} aria-label="Assunto" placeholder="Um assunto que caiba em uma aula" />
          <button type="submit" className="primary" disabled={!topic.trim() || isObscene(topic) || state === 'busy'}>
            {state === 'busy' ? 'Criando…' : state === 'failed' ? 'Tentar de novo' : 'Criar a prova'}
          </button>
        </form>
        {isObscene(topic) && (
          <p className="small" role="alert">
            Escolha outro assunto para a prova.
          </p>
        )}
        {state === 'failed' && (
          <p className="small" role="alert">
            Não deu para criar a prova agora. O assunto continua no campo.
          </p>
        )}
      </Card>
      {link && (
        <Card title={`Link da prova de ${made}`} line="O link é longo. Copie e cole inteiro.">
          <input className={styles.link} value={link} readOnly aria-label="Link da prova" onFocus={(e) => e.target.select()} />
          <div>
            <button
              type="button"
              className="quiet"
              onClick={async () => {
                await navigator.clipboard.writeText(link)
                setState('copied')
              }}
            >
              {state === 'copied' ? 'Link copiado' : 'Copiar link'}
            </button>
          </div>
          <div className={styles.notes}>
            <p>Todos que abrirem este link fazem a mesma prova na 1ª rodada. Da 2ª rodada em diante, cada pessoa recebe perguntas diferentes.</p>
            <p>As respostas esperadas ficam lacradas. Nem você nem os alunos veem.</p>
            <p>O link só abre neste endereço do Pupilo, que lacrou a prova.</p>
            <p>As perguntas não aparecem aqui. Para ver, abra o link e faça a prova.</p>
            <p>
              Nada volta para você por este link. O Pupilo não guarda quem abriu nem as notas. Para ver o resultado de um aluno, peça a folha para o professor.
            </p>
            <p>
              {authorOf(made, 1) === 'team'
                ? 'Estas perguntas foram escritas pela equipe do Pupilo.'
                : 'Estas perguntas foram escritas por um modelo de IA. Nenhuma pessoa revisou.'}
            </p>
          </div>
        </Card>
      )}
    </>
  )
}
