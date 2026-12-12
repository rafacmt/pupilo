'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { firstName, isCode, normalizeCode, restoredFacts, studentCode } from '../../lib/escola'
import { useText } from '../../lib/i18n'
import { COLORS, newPupil } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { ensureSession, supabase } from '../../lib/supabase'
import { Card } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import { Page } from '../shell/Page'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import styles from './Escola.module.css'

const TEXT = {
  pt: {
    title: 'Entrar na turma',
    line: 'Com o código pessoal que o professor passou (ALU-…). Na turma de demonstração, use o código da turma (PUP-…) e o seu primeiro nome.',
    code: 'Seu código',
    closed: 'Esta turma usa um código para cada aluno. Peça o seu ao professor.',
    name: 'Seu primeiro nome',
    join: 'Entrar',
    busy: 'Entrando…',
    off: 'A turma online não está ligada neste site.',
    notFound: 'Este código não existe ou foi trocado. Confira com o professor.',
    failed: 'Não deu para entrar agora. Tente de novo.',
    tasksFailed: 'Não deu para carregar as tarefas. Tente de novo.',
    startFailed: 'Não deu para abrir a tarefa. Tente de novo.',
    privacy:
      'O Pupilo Escola guarda no Supabase seu primeiro nome, a tarefa, os fatos ensinados e os resultados das provas. O professor da turma vê seu primeiro nome, contagens e resultados, além das dificuldades da turma. A coordenação vê só dados agregados. Sem e-mail e sem senha para entrar na turma. “Apagar tudo” nos Ajustes remove seus dados da turma antes de limpar este navegador.',
    tasks: 'Tarefas da turma',
    tasksLine: 'Escolha uma para criar o pupilo e começar a ensinar.',
    none: 'A turma ainda não tem tarefas.',
    due: (d: string) => `até ${new Date(d).toLocaleDateString('pt-BR')}`,
    start: 'Começar',
  },
  en: {
    title: 'Join the class',
    line: 'With the personal code your teacher gave you (ALU-…). In the demo class, use the class code (PUP-…) and your first name.',
    code: 'Your code',
    closed: 'This class uses one code per student. Ask your teacher for yours.',
    name: 'Your first name',
    join: 'Join',
    busy: 'Joining…',
    off: 'The online class is not turned on for this site.',
    notFound: 'This code does not exist or was replaced. Check it with your teacher.',
    failed: "Couldn't join now. Try again.",
    tasksFailed: "Couldn't load the tasks. Try again.",
    startFailed: "Couldn't open the task. Try again.",
    privacy:
      'Pupilo Escola stores your first name, assignment, taught facts and exam results in Supabase. Your teacher sees your first name, counts and scores, as well as class learning gaps. Coordinators see only aggregate data. No e-mail or password is needed to join the class. “Erase everything” in Settings removes your class data before clearing this browser.',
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
  const [pupils, update] = usePupils()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'notFound' | 'closed' | 'failed' | 'tasksFailed'>('idle')
  const [joined, setJoined] = useState<{ class_name: string; tasks: Task[] } | null>(null)
  const [taskState, setTaskState] = useState<'idle' | 'busy' | 'startFailed'>('idle')

  const personal = studentCode(code)
  const normalized = normalizeCode(code)
  const ready = personal !== null || (isCode(normalized) && firstName(name) !== null)

  async function join() {
    const student = firstName(name)
    if (!db || !(personal || student)) return
    setState('busy')
    try {
      await ensureSession(db)
      const { data, error } = personal
        ? await db.rpc('use_student_code', { p_code: personal })
        : await db.rpc('join_class', { p_code: normalized, p_name: student })
      if (error?.code === 'PT404' || error?.code === 'P0002') return setState('notFound')
      if (error?.code === 'PT403') return setState('closed')
      if (error || !data) return setState('failed')
      try {
        const { data: tasks, error } = await db.from('assignments').select('id, topic, due_at, sealed_exam').eq('class_id', data.class_id).order('created_at')
        if (error || !tasks) return setState('tasksFailed')
        setJoined({ class_name: data.class_name, tasks })
        setState('idle')
      } catch {
        setState('tasksFailed')
      }
    } catch {
      setState('failed')
    }
  }

  async function start(task: Task) {
    if (!db || !pupils || taskState === 'busy') return
    setTaskState('busy')
    try {
      const { data: row, error } = await db.rpc('start_task', { p_assignment: task.id })
      if (error || typeof row !== 'string') return setTaskState('startFailed')
      const existing = pupils.find((pupil) => pupil.escola?.pupil === row)
      if (existing) return router.push(`/pupils/${existing.id}`)
      const color = COLORS[Math.floor(Math.random() * COLORS.length)].name
      const pupil = newPupil(crypto.randomUUID(), 'Pupilo', task.topic, color)
      // On a new device the notebook comes back from the class: the facts this seat already taught.
      const { data: saved, error: savedError } = await db.from('pupils').select('facts').eq('id', row).maybeSingle()
      if (savedError) throw savedError
      const notebook = restoredFacts(saved?.facts)
      const sealed = task.sealed_exam ? { sealed: task.sealed_exam, round: 1, author: 'teacher' as const } : {}
      update((all) => [...all, { ...pupil, ...(notebook.length ? { notebook } : {}), ...sealed, escola: { pupil: row } }])
      router.push(`/pupils/${pupil.id}`)
    } catch {
      setTaskState('startFailed')
    }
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
          {taskState === 'startFailed' && (
            <p className="muted" role="alert">
              {t.startFailed}
            </p>
          )}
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
                    <Button variant="primary" disabled={!pupils || taskState === 'busy'} onClick={() => start(task)}>
                      {t.start}
                    </Button>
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
          <div className={styles.form}>
            <Field
              label={t.code}
              name="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ALU-XXXXXXXX"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={14}
            />
          </div>
          {!personal && (
            <div className={styles.form}>
              <Field label={t.name} name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={40} />
            </div>
          )}
          <div>
            <Button type="submit" variant="primary" disabled={!ready || state === 'busy'}>
              {state === 'busy' ? t.busy : t.join}
            </Button>
          </div>
          {state !== 'idle' && state !== 'busy' && (
            <p className="muted" role="alert">
              {t[state]}
            </p>
          )}
          <p className="muted small">{t.privacy}</p>
        </form>
      </Card>
    </Page>
  )
}
