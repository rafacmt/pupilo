'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { post } from '../../lib/api'
import { useText } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { isObscene } from '../../lib/topic'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import styles from './Escola.module.css'

const TEXT = {
  pt: {
    title: 'Nova turma',
    line: 'O pupilo de cada aluno faz uma prova de 6 perguntas sobre o assunto. A prova é escrita agora e fica selada: nem você nem os alunos veem as respostas.',
    name: 'Nome da turma, por exemplo 9º C',
    subject: 'Disciplina',
    grade: 'Série',
    topic: 'Assunto da tarefa',
    obscene: 'Escolha outro assunto.',
    create: 'Criar turma',
    creating: 'Escrevendo a prova…',
    failed: 'Não deu para criar a turma agora. Tente de novo.',
  },
  en: {
    title: 'New class',
    line: "Each student's pupil takes a 6-question exam on the topic. It is written now and sealed: neither you nor the students see the answers.",
    name: 'Class name, for example 9C',
    subject: 'Subject',
    grade: 'Grade',
    topic: 'Topic of the task',
    obscene: 'Choose another topic.',
    create: 'Create class',
    creating: 'Writing the exam…',
    failed: "Couldn't create the class now. Try again.",
  },
}

/** Opens a class in the school with one task: the topic, whose exam `/api/answer-key` writes and seals before the class exists. */
export function NewClass({ schoolId }: { schoolId: string }) {
  const t = useText(TEXT)
  const router = useRouter()
  const [form, setForm] = useState({ name: '', subject: '', grade: '', topic: '' })
  const [state, setState] = useState<'idle' | 'creating' | 'failed'>('idle')
  const bad = isObscene(form.topic)
  const ready = form.name.trim() && form.topic.trim() && !bad && state !== 'creating'

  async function create() {
    const db = supabase()
    if (!db) return
    setState('creating')
    try {
      const { sealed } = await post<{ sealed: string }>('answer-key', { topic: form.topic.trim(), round: 1, previous: [] })
      const { data, error } = await db.rpc('create_class', {
        p_school: schoolId,
        p_name: form.name,
        p_subject: form.subject,
        p_grade: form.grade,
        p_topic: form.topic,
        p_sealed: sealed,
      })
      if (error || !data?.class_id) throw error ?? new Error('create_class')
      router.push(`/escola/turmas/${data.class_id}`)
    } catch {
      setState('failed')
    }
  }

  const field = (key: keyof typeof form, label: string, max: number) => (
    <Field
      label={label}
      hideLabel
      name={key}
      placeholder={label}
      maxLength={max}
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
    />
  )

  return (
    <section className={styles.card}>
      <h2>{t.title}</h2>
      <p>{t.line}</p>
      <form
        className={styles.form}
        data-testid="new-class"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) create()
        }}
      >
        {field('name', t.name, 40)}
        {field('subject', t.subject, 40)}
        {field('grade', t.grade, 20)}
        {field('topic', t.topic, 80)}
        {bad && <p className={styles.muted}>{t.obscene}</p>}
        {state === 'failed' && <p role="alert">{t.failed}</p>}
        <div>
          <Button type="submit" variant="primary" disabled={!ready}>
            {state === 'creating' ? t.creating : t.create}
          </Button>
        </div>
      </form>
    </section>
  )
}
