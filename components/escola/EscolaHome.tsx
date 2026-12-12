'use client'

import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { useText } from '../../lib/i18n'
import { ensureSession, supabase } from '../../lib/supabase'
import styles from './Escola.module.css'
import { EscolaShell } from './EscolaShell'
import { SchoolDashboard } from './SchoolDashboard'

const TEXT = {
  pt: {
    off: 'A escola online não está ligada neste site.',
    loading: 'Abrindo…',
    title: 'O painel da escola',
    line: 'Veja o que cada turma ensinou aos pupilos, onde ela trava e quem pede sua atenção. Sem gabarito: o painel mostra a pergunta, nunca a resposta.',
    demo: 'Entrar como professor demo',
    demoBusy: 'Criando a escola demo…',
    demoLine: 'Abre uma escola de teste com 4 turmas de alunos fictícios, sem e-mail e sem senha.',
    account: 'Professor ou coordenação',
    email: 'E-mail',
    password: 'Senha (8 caracteres ou mais)',
    signIn: 'Entrar',
    signUp: 'Criar conta',
    toSignUp: 'Ainda não tenho conta',
    toSignIn: 'Já tenho conta',
    confirm: (e: string) => `Enviamos um link para ${e}. Abra o e-mail e confirme a conta para entrar.`,
    failed: 'Não deu certo. Confira o e-mail e a senha e tente de novo.',
    setup: 'Configure sua escola',
    create: 'Criar uma escola (coordenação)',
    schoolName: 'Nome da escola',
    yourName: 'Seu nome',
    createButton: 'Criar escola',
    join: 'Entrar numa escola (professor)',
    staffCode: 'Código da escola (ESC-…)',
    joinButton: 'Entrar na escola',
    out: 'Sair',
  },
  en: {
    off: 'The online school is not turned on for this site.',
    loading: 'Opening…',
    title: "The school's panel",
    line: 'See what each class taught their pupils, where it gets stuck and who needs your attention. No answer key: the panel shows the question, never the answer.',
    demo: 'Enter as a demo teacher',
    demoBusy: 'Creating the demo school…',
    demoLine: 'Opens a test school with 4 classes of fictional students, with no e-mail and no password.',
    account: 'Teacher or coordination',
    email: 'E-mail',
    password: 'Password (8 characters or more)',
    signIn: 'Sign in',
    signUp: 'Create account',
    toSignUp: "I don't have an account",
    toSignIn: 'I have an account',
    confirm: (e: string) => `We sent a link to ${e}. Open the e-mail and confirm the account to sign in.`,
    failed: "That didn't work. Check the e-mail and password and try again.",
    setup: 'Set up your school',
    create: 'Create a school (coordination)',
    schoolName: "School's name",
    yourName: 'Your name',
    createButton: 'Create school',
    join: 'Join a school (teacher)',
    staffCode: "School's code (ESC-…)",
    joinButton: 'Join school',
    out: 'Sign out',
  },
}

type School = { id: string; name: string; role: string; is_demo: boolean }

/** escola.usepupilo.com: the demo button and the e-mail sign-in, then the school's setup or its panel. */
export function EscolaHome() {
  const t = useText(TEXT)
  const db = supabase()
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [schools, setSchools] = useState<School[] | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(false)

  const loadSchools = useCallback(async () => {
    if (!db) return
    const { data } = await db.rpc('my_schools')
    setSchools((data as School[]) ?? [])
  }, [db])

  useEffect(() => {
    if (!db) return
    db.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = db.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [db])

  useEffect(() => {
    if (session) loadSchools()
    else setSchools(undefined)
  }, [session, loadSchools])

  async function demo() {
    if (!db) return
    setBusy(true)
    setProblem(false)
    try {
      await ensureSession(db)
      const { error } = await db.rpc('seed_demo')
      if (error) throw error
      await loadSchools()
    } catch {
      setProblem(true)
    }
    setBusy(false)
  }

  async function signOut() {
    await db?.auth.signOut()
    setSchools(undefined)
  }

  if (!db)
    return (
      <EscolaShell>
        <p className={styles.muted}>{t.off}</p>
      </EscolaShell>
    )
  if (session === undefined || (session && schools === undefined))
    return (
      <EscolaShell>
        <p className={styles.muted}>{t.loading}</p>
      </EscolaShell>
    )
  if (session && schools?.length) return <SchoolDashboard schoolId={schools[0].id} onSignOut={signOut} />

  const anonymous = !session || session.user.is_anonymous

  return (
    <EscolaShell
      me={
        session && (
          <button type="button" className="quiet" onClick={signOut}>
            {t.out}
          </button>
        )
      }
    >
      <section className={styles.hello}>
        <h1>{t.title}</h1>
        <p>{t.line}</p>
      </section>
      <div className={styles.grid2}>
        <section className={styles.panel}>
          <h2>{t.demo}</h2>
          <p className={styles.muted}>{t.demoLine}</p>
          <div>
            <button type="button" className="primary" onClick={demo} disabled={busy} data-testid="demo-teacher">
              {busy ? t.demoBusy : t.demo}
            </button>
          </div>
          {problem && (
            <p className={styles.muted} role="alert">
              {t.failed}
            </p>
          )}
        </section>
        {anonymous ? <SignIn /> : <Setup onDone={loadSchools} />}
      </div>
    </EscolaShell>
  )
}

function SignIn() {
  const t = useText(TEXT)
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | 'sent'>('idle')

  async function submit() {
    const db = supabase()
    if (!db) return
    setState('busy')
    const { error } =
      mode === 'in'
        ? await db.auth.signInWithPassword({ email, password })
        : await db.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/escola` } })
    setState(error ? 'failed' : mode === 'up' ? 'sent' : 'idle')
  }

  return (
    <section className={styles.panel}>
      <h2>{t.account}</h2>
      {state === 'sent' ? (
        <p role="status">{t.confirm(email)}</p>
      ) : (
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <label className={styles.form}>
            <span className={styles.muted}>{t.email}</span>
            <input type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className={styles.form}>
            <span className={styles.muted}>{t.password}</span>
            <input
              type="password"
              name="password"
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <div className={styles.row}>
            <button type="submit" className="primary" disabled={state === 'busy'}>
              {mode === 'in' ? t.signIn : t.signUp}
            </button>
            <button type="button" className="quiet" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
              {mode === 'in' ? t.toSignUp : t.toSignIn}
            </button>
          </div>
          {state === 'failed' && (
            <p className={styles.muted} role="alert">
              {t.failed}
            </p>
          )}
        </form>
      )}
    </section>
  )
}

function Setup({ onDone }: { onDone: () => void }) {
  const t = useText(TEXT)
  const [school, setSchool] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [failed, setFailed] = useState(false)

  async function run(fn: 'create_school' | 'join_school') {
    const db = supabase()
    if (!db) return
    const args = fn === 'create_school' ? { p_name: school, p_display_name: name } : { p_code: code, p_display_name: name }
    const { error } = await db.rpc(fn, args)
    setFailed(Boolean(error))
    if (!error) onDone()
  }

  return (
    <section className={styles.panel}>
      <h2>{t.setup}</h2>
      <label className={styles.form}>
        <span className={styles.muted}>{t.yourName}</span>
        <input name="display_name" autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault()
          run('create_school')
        }}
      >
        <b>{t.create}</b>
        <input name="school" aria-label={t.schoolName} placeholder={t.schoolName} maxLength={80} value={school} onChange={(e) => setSchool(e.target.value)} />
        <div>
          <button type="submit" className="primary" disabled={!school.trim() || !name.trim()}>
            {t.createButton}
          </button>
        </div>
      </form>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault()
          run('join_school')
        }}
      >
        <b>{t.join}</b>
        <input name="staff_code" aria-label={t.staffCode} placeholder="ESC-XXXXXX" maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} />
        <div>
          <button type="submit" disabled={!code.trim() || !name.trim()}>
            {t.joinButton}
          </button>
        </div>
      </form>
      {failed && (
        <p className={styles.muted} role="alert">
          {t.failed}
        </p>
      )}
    </section>
  )
}
