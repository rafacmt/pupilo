'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useText } from '../../lib/i18n'
import { ensureSession, supabase } from '../../lib/supabase'
import { Card } from '../shell/Card'
import { List, ListRow } from '../shell/ListRow'
import styles from './Escola.module.css'

const TEXT = {
  pt: {
    title: 'Pupilo Escola',
    line: 'Turmas, código de entrada e o painel com as lacunas de cada aluno.',
    demo: 'Entrar como professor demo',
    busy: 'Criando a turma…',
    off: 'A turma online não está ligada neste site.',
    failed: 'Não deu para entrar agora. Tente de novo.',
    ready: 'Sua turma demo está pronta.',
    code: 'Código da turma',
    share: 'Os alunos entram em /class com este código e o primeiro nome.',
    panel: 'Abrir o painel da turma',
    classes: 'Suas turmas',
    session: 'Sessão anônima: sem e-mail e sem senha. Fica só neste navegador.',
  },
  en: {
    title: 'Pupilo Escola',
    line: "Classes, a join code and the panel with each student's gaps.",
    demo: 'Enter as a demo teacher',
    busy: 'Creating the class…',
    off: 'The online class is not turned on for this site.',
    failed: "Couldn't sign in now. Try again.",
    ready: 'Your demo class is ready.',
    code: 'Class code',
    share: 'Students join at /class with this code and their first name.',
    panel: "Open the class's panel",
    classes: 'Your classes',
    session: 'Anonymous session: no e-mail and no password. It stays in this browser.',
  },
}

type ClassRow = { id: string; name: string; subject: string; join_code: string }

/** The demo teacher's way in: one button that opens an anonymous session, seeds a demo class and shows its code. */
export function DemoTeacher() {
  const t = useText(TEXT)
  const db = supabase()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [seeded, setSeeded] = useState<{ class_id: string; join_code: string } | null>(null)
  const [classes, setClasses] = useState<ClassRow[]>([])

  useEffect(() => {
    if (!db) return
    db.auth.getSession().then(({ data }) => {
      const uid = data.session?.user.id
      if (!uid) return
      db.from('classes')
        .select('id, name, subject, join_code')
        .eq('teacher_id', uid)
        .order('created_at')
        .then(({ data: rows }) => setClasses(rows ?? []))
    })
  }, [db])

  async function enter() {
    if (!db) return
    setState('busy')
    try {
      await ensureSession(db)
      const { data, error } = await db.rpc('seed_demo')
      if (error) throw error
      setSeeded(data)
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  if (!db)
    return (
      <Card title={t.title} line={t.line}>
        <p className="muted">{t.off}</p>
      </Card>
    )

  return (
    <Card title={t.title} line={t.line}>
      {seeded ? (
        <div className={styles.stack}>
          <p>{t.ready}</p>
          <p className={styles.code}>
            <span className="muted small">{t.code}</span>
            <output data-testid="join-code">{seeded.join_code}</output>
          </p>
          <p className="muted small">{t.share}</p>
          <div>
            <Link className="primary" href={`/escola/turmas/${seeded.class_id}`}>
              {t.panel}
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.stack}>
          <div>
            <button type="button" className="primary" onClick={enter} disabled={state === 'busy'}>
              {state === 'busy' ? t.busy : t.demo}
            </button>
          </div>
          {state === 'failed' && (
            <p className="muted" role="alert">
              {t.failed}
            </p>
          )}
          <p className="muted small">{t.session}</p>
        </div>
      )}
      {classes.length > 0 && !seeded && (
        <List label={t.classes}>
          {classes.map((c) => (
            <ListRow key={c.id} title={c.name} line={`${c.subject} · ${c.join_code}`} href={`/escola/turmas/${c.id}`} />
          ))}
        </List>
      )}
    </Card>
  )
}
