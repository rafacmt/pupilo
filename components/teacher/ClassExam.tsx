'use client'

import { useRef, useState } from 'react'
import { post } from '../../lib/api'
import { bnccFor } from '../../lib/bncc'
import { useText } from '../../lib/i18n'
import { authorOf } from '../../lib/pupils'
import { isObscene } from '../../lib/topic'
import { BnccList } from '../bncc/BnccList'
import { Card } from '../shell/Card'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Notice } from '../ui/Notice'
import { FromMaterial } from './FromMaterial'
import { classLink } from './link'
import styles from './Teacher.module.css'

const TEXT = {
  pt: {
    intro: 'Um link que dá as mesmas 6 perguntas a todos que abrirem.',
    topic: 'Assunto',
    placeholder: 'Um assunto que caiba em uma aula',
    busy: 'Criando…',
    retry: 'Tentar de novo',
    create: 'Criar a prova',
    refused: 'Escolha outro assunto para a prova.',
    failed: 'Não deu para criar a prova agora. O assunto continua no campo.',
    linkOf: (topic: string) => `Link da prova de ${topic}`,
    long: 'O link é longo. Copie e cole inteiro.',
    link: 'Link da prova',
    copied: 'Link copiado',
    manual: 'Copie o link manualmente',
    copy: 'Copiar link',
    same: 'Todos que abrirem este link fazem a mesma prova na 1ª rodada. Da 2ª rodada em diante, cada pessoa recebe perguntas diferentes.',
    hidden: 'As respostas esperadas ficam escondidas. Nem você nem os alunos veem.',
    site: 'O link só funciona neste site.',
    questions: 'As perguntas não aparecem aqui. Para ver, abra o link e faça a prova.',
    nothing:
      'Nada volta para você por este link. O Pupilo não guarda quem abriu nem as notas. Para ver o resultado de um aluno, peça a folha para o professor.',
    team: 'Estas perguntas foram escritas pela equipe do Pupilo.',
    model: 'Estas perguntas foram escritas por IA. Ninguém revisou.',
    material: 'Estas perguntas foram escritas por IA a partir do seu material. Ninguém revisou.',
    bncc: 'Códigos da BNCC deste assunto',
    bnccNote: 'Achados pelas palavras do assunto, em Ciências do 6º ao 9º ano e Ciências da Natureza do Ensino Médio. Confira antes de usar no seu plano.',
  },
  en: {
    intro: 'A link that gives the same 6 questions to everyone who opens it.',
    topic: 'Topic',
    placeholder: 'A topic that fits in one class',
    busy: 'Creating…',
    retry: 'Try again',
    create: 'Create the exam',
    refused: 'Choose another topic for the exam.',
    failed: "Couldn't create the exam right now. The topic is still in the field.",
    linkOf: (topic: string) => `Exam link for ${topic}`,
    long: 'The link is long. Copy and paste all of it.',
    link: 'Exam link',
    copied: 'Link copied',
    manual: 'Copy the link manually',
    copy: 'Copy link',
    same: 'Everyone who opens this link takes the same exam in round 1. From round 2 on, each person gets different questions.',
    hidden: 'The expected answers stay hidden. Neither you nor the students see them.',
    site: 'The link works only on this site.',
    questions: 'The questions do not show here. To see them, open the link and take the exam.',
    nothing:
      "Nothing comes back to you through this link. Pupilo doesn't keep who opened it or the scores. To see a student's result, ask for the Teacher's sheet.",
    team: 'These questions were written by the Pupilo team.',
    model: 'These questions were written by AI. No one reviewed them.',
    material: 'These questions were written by AI from your material. No one reviewed them.',
    bncc: 'BNCC codes for this topic',
    bnccNote:
      "Found by the topic's words, in Brazil's Ciências for 6th to 9th grade and Natural Sciences for high school. Check them before using them in your plan.",
  },
}

/**
 * For a teacher: writes and seals one exam for a topic and gives a link that carries it, so every student who
 * opens the link gets the same six questions in round 1. Nothing is stored, and the questions are not shown.
 */
export function ClassExam() {
  const [topic, setTopic] = useState('')
  const [link, setLink] = useState('')
  const [made, setMade] = useState('')
  const [fromMaterial, setFromMaterial] = useState(false)
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const t = useText(TEXT)
  const codes = link ? bnccFor(made) : []

  async function create() {
    setState('busy')
    try {
      const { sealed } = await post<{ sealed: string }>('answer-key', { topic: topic.trim(), round: 1, previous: [] })
      setLink(classLink(location.origin, sealed, topic.trim()))
      setMade(topic.trim())
      setFromMaterial(false)
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <p className="muted">{t.intro}</p>
      <Card title={t.topic}>
        <form
          className={styles.row}
          onSubmit={(e) => {
            e.preventDefault()
            if (topic.trim() && !isObscene(topic)) create()
          }}
        >
          <Field label={t.topic} value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} placeholder={t.placeholder} />
          <Button variant="primary" type="submit" disabled={!topic.trim() || isObscene(topic) || state === 'busy'}>
            {state === 'busy' ? t.busy : state === 'failed' ? t.retry : t.create}
          </Button>
        </form>
        {isObscene(topic) && <Notice className="small">{t.refused}</Notice>}
        {state === 'failed' && <Notice className="small">{t.failed}</Notice>}
      </Card>
      <FromMaterial
        onReady={(exam) => {
          setLink(classLink(location.origin, exam.sealed, exam.topic))
          setMade(exam.topic)
          setFromMaterial(true)
        }}
      />
      {link && (
        <Card title={t.linkOf(made)} line={t.long}>
          <CopyLink key={link} link={link} />
          <ul className={styles.notes}>
            <li>{t.same}</li>
            <li>{t.hidden}</li>
            <li>{t.site}</li>
            <li>{t.questions}</li>
            <li>{t.nothing}</li>
            <li>{fromMaterial ? t.material : authorOf(made, 1) === 'team' ? t.team : t.model}</li>
          </ul>
        </Card>
      )}
      {codes.length > 0 && (
        <Card title={t.bncc} line={t.bnccNote}>
          <BnccList codes={codes} />
        </Card>
      )}
    </>
  )
}

function CopyLink({ link }: { link: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle')
  const t = useText(TEXT)

  async function copy() {
    setState('copying')
    try {
      await navigator.clipboard.writeText(link)
      setState('copied')
    } catch {
      input.current?.focus()
      input.current?.select()
      setState('manual')
    }
  }

  return (
    <>
      <div className={styles.row}>
        <Field label={t.link} ref={input} className={styles.link} value={link} readOnly onFocus={(e) => e.target.select()} />
      </div>
      <div>
        <Button variant="quiet" disabled={state === 'copying'} onClick={copy}>
          {state === 'copied' ? t.copied : t.copy}
        </Button>
        {state === 'manual' && <p role="status">{t.manual}</p>}
      </div>
    </>
  )
}
