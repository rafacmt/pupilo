'use client'

import { type FormEvent, useState } from 'react'
import { useLocale, useText } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import styles from './Escola.module.css'

const TEXT = {
  pt: {
    title: 'Resumo por e-mail',
    line: 'Só números da turma: as perguntas mais erradas e quantos alunos pedem atenção. Nenhum nome de aluno, nenhuma resposta.',
    email: 'Seu e-mail',
    send: 'Enviar resumo',
    busy: 'Enviando…',
    sent: (to: string) => `Resumo enviado para ${to}.`,
    wait: 'Esta turma já recebeu 3 resumos há pouco. Espere alguns minutos.',
    failed: 'Não deu para enviar. Só o professor da turma pode enviar o resumo.',
  },
  en: {
    title: 'Summary by e-mail',
    line: 'Class numbers only: the questions missed most and how many students need a look. No student names, no answers.',
    email: 'Your e-mail',
    send: 'Send summary',
    busy: 'Sending…',
    sent: (to: string) => `Summary sent to ${to}.`,
    wait: 'This class got 3 summaries a moment ago. Wait a few minutes.',
    failed: "Couldn't send it. Only the class's teacher can send the summary.",
  },
}

/** The teacher types their own address and gets the class summary from `/api/digest`. */
export function DigestEmail({ classId }: { classId: string }) {
  const t = useText(TEXT)
  const locale = useLocale()
  const [to, setTo] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'wait' | 'failed'>('idle')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setState('busy')
    try {
      const token = (await supabase()?.auth.getSession())?.data.session?.access_token
      if (!token) return setState('failed')
      const answer = await fetch('/api/digest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ to: to.trim(), classId, token, locale }),
      })
      const body = answer.ok ? await answer.json() : null
      setState(body?.sent ? 'sent' : body?.wait ? 'wait' : 'failed')
    } catch {
      setState('failed')
    }
  }

  return (
    <section className={styles.panel}>
      <h2>{t.title}</h2>
      <p className={styles.muted}>{t.line}</p>
      <form className={styles.form} onSubmit={submit}>
        <Field label={t.email} type="email" name="email" autoComplete="email" required maxLength={254} value={to} onChange={(e) => setTo(e.target.value)} />
        <Button variant="quiet" type="submit" disabled={state === 'busy'}>
          {state === 'busy' ? t.busy : t.send}
        </Button>
      </form>
      {(state === 'sent' || state === 'wait' || state === 'failed') && (
        <p className={styles.muted} role="status">
          {state === 'sent' ? t.sent(to.trim()) : t[state]}
        </p>
      )}
    </section>
  )
}
