'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { firstName, isCode, normalizeCode } from '../../lib/escola'
import { useText } from '../../lib/i18n'
import { COLORS, newPupil } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { ensureSession, supabase } from '../../lib/supabase'
import { Card } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import { Page } from '../shell/Page'
import styles from './Escola.module.css'

const TEXT = {
  pt: {
    title: 'Entrar na turma',
    line: 'Com o código que o professor passou e o seu primeiro nome.',
    code: 'Código da turma',
    name: 'Seu primeiro nome',
    join: 'Entrar',
    busy: 'Entrando…',
    off: 'A turma online não está ligada neste site.',
    notFound: 'Nenhuma turma tem este código. Confira com o professor.',
    failed: 'Não deu para entrar agora. Tente de novo.',
    privacy: 'O professor vê seu primeiro nome, o que você ensinou ao pupilo e as notas das provas. Sem e-mail e sem senha.',
    tasks: 'Tarefas da turma',
    tasksLine: 'Escolha uma para criar o pupilo e começar a ensinar.',
    none: 'A turma ainda não tem tarefas.',
    due: (d: string) => `até ${new Date(d).toLocaleDateString('pt-BR')}`,
    start: 'Começar',
  },
  en: {
    title: 'Join the class',
    line: 'With the code your teacher gave you and your first name.',
    code: 'Class code',
    name: 'Your first name',
    join: 'Join',
    busy: 'Joining…',
    off: 'The online class is not turned on for this site.',
    notFound: 'No class has this code. Check it with your teacher.',
    failed: "Couldn't join now. Try again.",
    privacy: 'Your teacher sees your first name, what you taught your pupil and your exam scores. No e-mail and no password.',
    tasks: "The class's tasks",
    tasksLine: 'Pick one to create the pupil and start teaching.',
    none: 'The class has no tasks yet.',
    due: (d: string) => `by ${new Date(d).toLocaleDateString('en-US')}`,
    start: 'Start',
  },
}

type Task = { id: string; topic: string; due_at: string | null; sealed_exam: string | null }

/** A student joins a class with its code and a first name, on an anonymous session, then picks a task to teach. */
export function CodeJoin() {
  const t = useText(TEXT)
  const db = supabase()
  const router = useRouter()
  const [, update] = usePupils()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'notFound' | 'failed'>('idle')
  const [joined, setJoined] = useState<{ class_name: string; member_id: string; tasks: Task[] } | null>(null)

  const normalized = normalizeCode(code)
  const ready = isCode(normalized) && firstName(name) !== null

  async function join() {
    const student = firstName(name)
    if (!db || !student) return
    setState('busy')
    try {
      await ensureSession(db)
      const { data, error } = await db.rpc('join_class', { p_code: normalized, p_name: student })
      if (error) return setState(error.code === 'P0002' ? 'notFound' : 'failed')
      const { data: tasks } = await db.from('assignments').select('id, topic, due_at, sealed_exam').eq('class_id', data.class_id).order('created_at')
      setJoined({ class_name: data.class_name, member_id: data.member_id, tasks: tasks ?? [] })
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  async function start(task: Task) {
    if (!db || !joined) return
    await db
      .from('pupils')
      .upsert(
        { member_id: joined.member_id, assignment_id: task.id, topic: task.topic, name: 'Pupilo' },
        { onConflict: 'member_id,assignment_id', ignoreDuplicates: true },
      )
    const color = COLORS[Math.floor(Math.random() * COLORS.length)].name
    const pupil = newPupil(crypto.randomUUID(), 'Pupilo', task.topic, color)
    const sealed = task.sealed_exam ? { sealed: task.sealed_exam, round: 1, author: 'teacher' as const } : {}
    update((all) => [...all, { ...pupil, ...sealed }])
    router.push(`/pupils/${pupil.id}`)
  }

  if (!db)
    return (
      <Page title={t.title}>
        <p className="muted">{t.off}</p>
      </Page>
    )

  if (joined)
    return (
      <Page title={joined.class_name}>
        <Card title={t.tasks} line={t.tasksLine}>
          {joined.tasks.length === 0 ? (
            <p className="muted">{t.none}</p>
          ) : (
            <List label={t.tasks} divided>
              {joined.tasks.map((task) => (
                <ListRow
                  key={task.id}
                  title={task.topic}
                  line={task.due_at ? t.due(task.due_at) : undefined}
                  trailing={
                    <button type="button" className="primary" onClick={() => start(task)}>
                      {t.start}
                    </button>
                  }
                />
              ))}
            </List>
          )}
        </Card>
      </Page>
    )

  return (
    <Page title={t.title} line={t.line}>
      <Card title={t.title}>
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault()
            if (ready) join()
          }}
        >
          <label className={styles.form}>
            <span className="muted small">{t.code}</span>
            <input
              name="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="PUP-XXXXXX"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={12}
            />
          </label>
          <label className={styles.form}>
            <span className="muted small">{t.name}</span>
            <input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={40} />
          </label>
          <div>
            <button type="submit" className="primary" disabled={!ready || state === 'busy'}>
              {state === 'busy' ? t.busy : t.join}
            </button>
          </div>
          {(state === 'notFound' || state === 'failed') && (
            <p className="muted" role="alert">
              {state === 'notFound' ? t.notFound : t.failed}
            </p>
          )}
          <p className="muted small">{t.privacy}</p>
        </form>
      </Card>
    </Page>
  )
}
