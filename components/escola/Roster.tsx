'use client'

import { useCallback, useEffect, useState } from 'react'
import { firstName } from '../../lib/escola'
import { useText } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import styles from './Escola.module.css'

const TEXT = {
  pt: {
    title: 'Alunos da turma',
    line: 'Você cadastra os alunos. Cada um recebe um código pessoal para entrar em usepupilo.com/class, sem e-mail e sem senha. O código aparece só agora: imprima ou anote a lista.',
    names: 'Primeiros nomes, um por linha',
    add: 'Cadastrar alunos',
    adding: 'Cadastrando…',
    tooMany: 'Uma turma tem até 60 alunos, e cada nome até 40 letras.',
    failed: 'Não deu para salvar agora. Tente de novo.',
    codes: 'Códigos para entregar',
    print: 'Imprimir a lista',
    joined: 'já entrou',
    waiting: 'ainda não entrou',
    newCode: 'Novo código',
    newCodeLine: 'Use se o aluno perdeu o código ou trocou de aparelho. O código antigo deixa de valer e o caderno da turma continua.',
    remove: 'Tirar da turma',
    confirm: 'Confirmar: apaga o pupilo e as provas dele nesta turma',
    cancel: 'Cancelar',
    empty: 'Nenhum aluno cadastrado ainda.',
  },
  en: {
    title: "The class's students",
    line: 'You add the students. Each gets a personal code to sign in at usepupilo.com/class, with no e-mail and no password. A code is shown only now: print or write down the list.',
    names: 'First names, one per line',
    add: 'Add students',
    adding: 'Adding…',
    tooMany: 'A class takes up to 60 students, and each name up to 40 letters.',
    failed: "Couldn't save now. Try again.",
    codes: 'Codes to hand out',
    print: 'Print the list',
    joined: 'signed in',
    waiting: 'not signed in yet',
    newCode: 'New code',
    newCodeLine: 'Use it when a student lost the code or changed device. The old code stops working and the class notebook stays.',
    remove: 'Remove from the class',
    confirm: "Confirm: erases the student's pupil and exams in this class",
    cancel: 'Cancel',
    empty: 'No students yet.',
  },
}

type Seat = { id: string; display_name: string; user_id: string | null }

/** The class's roster for its own teacher: add students by first name, hand out their codes, replace a code, remove a student. */
export function Roster({ classId, onChange }: { classId: string; onChange: () => void }) {
  const t = useText(TEXT)
  const db = supabase()
  const [mine, setMine] = useState(false)
  const [seats, setSeats] = useState<Seat[]>([])
  const [codes, setCodes] = useState<Record<string, string>>({})
  const [names, setNames] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'tooMany' | 'failed'>('idle')
  const [removing, setRemoving] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!db) return
    const [{ data: session }, { data: owner }, { data: rows }] = await Promise.all([
      db.auth.getSession(),
      db.from('classes').select('teacher_id').eq('id', classId).maybeSingle(),
      db.from('members').select('id, display_name, user_id').eq('class_id', classId).order('joined_at'),
    ])
    setMine(Boolean(session.session && owner?.teacher_id === session.session.user.id))
    setSeats(rows ?? [])
  }, [db, classId])

  useEffect(() => {
    load()
  }, [load])

  if (!db || !mine) return null

  const list = names
    .split('\n')
    .map((n) => n.trim())
    .filter(Boolean)
  const valid = list.length > 0 && list.length + seats.length <= 60 && list.every((n) => firstName(n) !== null)

  async function add() {
    if (!db) return
    if (!valid) return setState('tooMany')
    setState('busy')
    const { data, error } = await db.rpc('add_students', { p_class: classId, p_names: list.map((n) => firstName(n)) })
    if (error || !Array.isArray(data)) return setState('failed')
    setCodes((c) => ({ ...c, ...Object.fromEntries(data.map((s: { member_id: string; code: string }) => [s.member_id, s.code])) }))
    setNames('')
    setState('idle')
    await load()
    onChange()
  }

  async function newCode(seat: string) {
    if (!db) return
    const { data, error } = await db.rpc('new_student_code', { p_member: seat })
    if (error || typeof data !== 'string') return setState('failed')
    setCodes((c) => ({ ...c, [seat]: data }))
    await load()
  }

  async function remove(seat: string) {
    if (!db) return
    const { error } = await db.from('members').delete().eq('id', seat)
    setRemoving(null)
    if (error) return setState('failed')
    await load()
    onChange()
  }

  const handed = seats.filter((s) => codes[s.id])

  return (
    <section className={styles.panel} data-testid="roster">
      <div className={styles.panelHead}>
        <h2>{t.title}</h2>
        <p>{t.line}</p>
      </div>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <Field multiline label={t.names} name="names" rows={4} value={names} onChange={(e) => setNames(e.target.value)} />
        <div>
          <Button type="submit" variant="primary" disabled={state === 'busy' || list.length === 0}>
            {state === 'busy' ? t.adding : t.add}
          </Button>
        </div>
        {(state === 'tooMany' || state === 'failed') && (
          <p className={styles.muted} role="alert">
            {t[state]}
          </p>
        )}
      </form>
      {handed.length > 0 && (
        <div className={styles.stack}>
          <h3>{t.codes}</h3>
          <table className={styles.table} data-testid="student-codes">
            <tbody>
              {handed.map((s) => (
                <tr key={s.id}>
                  <td>{s.display_name}</td>
                  <td>
                    <output className={styles.code}>{codes[s.id]}</output>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div>
            <Button variant="quiet" onClick={() => window.print()}>
              {t.print}
            </Button>
          </div>
        </div>
      )}
      {seats.length === 0 ? (
        <p className={styles.muted}>{t.empty}</p>
      ) : (
        <table className={styles.table}>
          <tbody>
            {seats.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.display_name}
                  <small>{s.user_id ? t.joined : t.waiting}</small>
                </td>
                <td className={styles.num}>
                  {removing === s.id ? (
                    <>
                      <Button variant="primary" onClick={() => remove(s.id)}>
                        {t.confirm}
                      </Button>{' '}
                      <Button variant="quiet" onClick={() => setRemoving(null)}>
                        {t.cancel}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="quiet" title={t.newCodeLine} onClick={() => newCode(s.id)}>
                        {t.newCode}
                      </Button>{' '}
                      <Button variant="ghost" onClick={() => setRemoving(s.id)}>
                        {t.remove}
                      </Button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
