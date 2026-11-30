'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { tap } from '../../lib/haptic'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { usePupils } from '../../lib/storage'
import { exportPupil, fileName, importPupil, MAX_BYTES } from '../../lib/transfer'
import { Icon } from '../icon/Icon'
import { PageShell } from '../onboarding/PageShell'
import { coverColor } from '../pupil/color'
import { stillOf } from '../pupil/stills'
import { Notebook } from '../room/Notebook'
import { QUESTIONS } from '../room/useExam'
import styles from './Insights.module.css'
import { type PupilInsight, type QuestionStatus, summarise } from './summary'

const GROUPS: { status: QuestionStatus; title: string }[] = [
  { status: 'known', title: 'Já Sabe' },
  { status: 'learned', title: 'Aprendeu Depois' },
  { status: 'rejected', title: 'Respondeu e Não Foi Aceito' },
  { status: 'open', title: 'Ainda em Aberto' },
]
const UNDO_MS = 8000
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function Still({ pupil }: { pupil: PupilRecord }) {
  // biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise
  return <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil))} alt="" />
}

function download(pupil: PupilRecord) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([exportPupil(pupil)], { type: 'application/json' }))
  link.download = fileName(pupil)
  link.click()
  URL.revokeObjectURL(link.href)
}

/** The button that reads an exported file. `done` gets the pupil, or `null` when the file is not one. */
function ImportPupil({ className, done }: { className: string; done: (pupil: PupilRecord | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) done(file.size > MAX_BYTES ? null : importPupil(await file.text(), crypto.randomUUID()))
        }}
      />
      <button type="button" className={className} onClick={() => input.current?.click()}>
        Importar Pupilo
      </button>
    </>
  )
}

function PupilBlock({
  pupil,
  insight,
  rename,
  archive,
  remove,
}: {
  pupil: PupilRecord
  insight: PupilInsight
  rename: (name: string) => void
  archive: () => void
  remove: () => void
}) {
  const [renaming, setRenaming] = useState(false)
  const [menu, setMenu] = useState(false)
  const [reading, setReading] = useState(false)
  const router = useRouter()
  const [name, setName] = useState(pupil.name)
  const trigger = useRef<HTMLButtonElement>(null)
  const more = useRef<HTMLDivElement>(null)
  const asked = GROUPS.some((g) => insight.questions[g.status].length > 0)

  useEffect(() => {
    if (!menu) return
    const outside = (e: PointerEvent) => {
      if (!more.current?.contains(e.target as Node)) setMenu(false)
    }
    const byEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMenu(false)
      trigger.current?.focus()
    }
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting || setMenu(false))
    if (trigger.current) seen.observe(trigger.current)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', byEscape)
    return () => {
      seen.disconnect()
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', byEscape)
    }
  }, [menu])

  return (
    <section className={styles.pupil} data-pupil={pupil.color} aria-label={pupil.name}>
      <header className={styles.who}>
        <div className={styles.thumb}>
          <Still pupil={pupil} />
        </div>
        {renaming ? (
          <form
            className={`${styles.rename} appear`}
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) rename(name.trim())
              setRenaming(false)
            }}
          >
            {/* biome-ignore lint/a11y/noAutofocus: the field appears because the user asked to rename */}
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={16} aria-label="Novo nome" autoFocus />
            <button type="button" className="quiet" onClick={() => setRenaming(false)}>
              Cancelar
            </button>
            <button type="submit" className="primary" disabled={!name.trim()}>
              Salvar
            </button>
          </form>
        ) : (
          <>
            <div>
              <h2>{pupil.name}</h2>
              <p className="muted small">
                {pupil.topic} · {count(insight.facts, 'fato', 'fatos')}
              </p>
            </div>
            <Link className="quiet" href={`/pupils/${pupil.id}`}>
              Ensinar
            </Link>
            <button type="button" className="round" onClick={() => setReading(true)} aria-label={`Caderno de ${pupil.name}`} data-tip="Caderno">
              <Icon name="menu_book" />
            </button>
            <div className={styles.more} ref={more}>
              <button
                type="button"
                ref={trigger}
                className={`round ${styles.trigger}`}
                aria-label="Mais Ações"
                data-tip="Mais Ações"
                data-tip-place="end"
                aria-haspopup="menu"
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
              >
                <Icon name="more_horiz" />
              </button>
              {menu && (
                <div className={styles.menu} role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className={`tint ${styles.item}`}
                    onClick={() => {
                      setMenu(false)
                      setName(pupil.name)
                      setRenaming(true)
                    }}
                  >
                    <Icon name="edit" />
                    Renomear
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={`tint ${styles.item}`}
                    onClick={() => {
                      setMenu(false)
                      download(pupil)
                    }}
                  >
                    <Icon name="download" />
                    Exportar
                  </button>
                  {!pupil.archived && (
                    <button
                      type="button"
                      role="menuitem"
                      className={`tint ${styles.item}`}
                      onClick={() => {
                        setMenu(false)
                        archive()
                      }}
                    >
                      <Icon name="archive" />
                      Arquivar
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    className={`tint ${styles.item} ${styles.destructive}`}
                    onClick={() => {
                      setMenu(false)
                      remove()
                    }}
                  >
                    <Icon name="delete" />
                    Apagar
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </header>

      {insight.history.length > 0 ? (
        <ol className={styles.rounds} aria-label="Nota de cada prova">
          {insight.history.map(({ round, score }, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the exams never reorder
            <li key={i}>
              <span className="muted small">{round ? `Rodada ${round}` : `Prova ${i + 1}`}</span>
              <span className={styles.bar} style={{ '--score': score / QUESTIONS } as CSSProperties} />
              <b className={styles.round}>
                {score} de {QUESTIONS}
              </b>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted small">Ainda sem prova</p>
      )}

      {asked && (
        <div className={styles.groups}>
          {GROUPS.map(
            ({ status, title }) =>
              insight.questions[status].length > 0 && (
                <div key={status} className={styles.group} data-status={status}>
                  <h3>
                    {title} <span>{insight.questions[status].length}</span>
                  </h3>
                  <ul>
                    {insight.questions[status].map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ul>
                </div>
              ),
          )}
        </div>
      )}

      {reading && <Notebook pupil={pupil} fresh={[]} close={() => setReading(false)} openDoubt={() => router.push(`/pupils/${pupil.id}`)} />}
    </section>
  )
}

/** "Seu Conhecimento": what the records in this browser say about what the user taught and what is still open. */
export function Insights() {
  const [pupils, update] = usePupils()
  const [removed, setRemoved] = useState<{ pupil: PupilRecord; index: number }>()
  const [notice, setNotice] = useState<string>()

  useEffect(() => {
    if (!removed && !notice) return
    const id = setTimeout(() => {
      setRemoved(undefined)
      setNotice(undefined)
    }, UNDO_MS)
    return () => clearTimeout(id)
  }, [removed, notice])

  const imported = (pupil: PupilRecord | null) => {
    setRemoved(undefined)
    if (!pupil) return setNotice('Não deu para importar. Escolha um arquivo exportado pelo Pupilo.')
    try {
      update((all) => [...all, pupil])
      setNotice('Pupilo importado')
    } catch {
      setNotice('Não coube neste navegador. Apague um pupilo e tente de novo.')
    }
  }

  if (!pupils)
    return (
      <PageShell title="Seu Conhecimento">
        <div className={`skeleton ${styles.skeletonReview}`} />
        <div className={styles.totals}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`skeleton ${styles.skeletonTile}`} />
          ))}
        </div>
        <div className={`skeleton ${styles.skeletonPupil}`} />
      </PageShell>
    )

  const toast = removed ? (
    <div className={styles.toast} role="status">
      Pupilo apagado
      <button
        type="button"
        className={`tint ${styles.undo}`}
        onClick={() => {
          tap()
          update((all) => [...all.slice(0, removed.index), removed.pupil, ...all.slice(removed.index)])
          setRemoved(undefined)
        }}
      >
        Desfazer
      </button>
    </div>
  ) : (
    notice && (
      <div className={`${styles.toast} ${styles.plain}`} role="status">
        {notice}
      </div>
    )
  )
  const { review, totals, pupils: each, teaching } = summarise(pupils)
  const reviewed = review && pupils.find((p) => p.id === review.id)

  if (pupils.length === 0)
    return (
      <PageShell title="Seu Conhecimento">
        <div className="empty">
          <span className="empty-mark">
            <Icon name="book_2" />
          </span>
          <h2>Nada para Mostrar Ainda</h2>
          <p className="muted">Ensine um assunto a um pupilo e faça uma prova para ver o que ficou.</p>
          <Link className="primary" href="/">
            Criar Pupilo
          </Link>
          <ImportPupil className="quiet" done={imported} />
        </div>
        {toast}
      </PageShell>
    )

  return (
    <PageShell title="Seu Conhecimento" action={<ImportPupil className="quiet" done={imported} />}>
      {review && reviewed && (
        <section className={styles.review} data-pupil={review.color} aria-label="Hora de Revisar">
          <div className={styles.reviewText}>
            <span className={styles.eyebrow}>Hora de Revisar</span>
            <h2>{review.topic}</h2>
            <p>
              {review.name} voltou da prova com {count(review.doubts, 'dúvida', 'dúvidas')}.
            </p>
          </div>
          <Link className={`primary ${styles.reviewAction}`} href={`/pupils/${review.id}`}>
            Revisar com {review.name}
          </Link>
          <div className={styles.reviewPupil}>
            <Still pupil={reviewed} />
          </div>
        </section>
      )}

      <dl className={styles.totals}>
        {[
          [totals.topics, totals.topics === 1 ? 'tema' : 'temas'],
          [totals.facts, totals.facts === 1 ? 'fato ensinado' : 'fatos ensinados'],
          [totals.exams, totals.exams === 1 ? 'prova feita' : 'provas feitas'],
          [totals.doubts, totals.doubts === 1 ? 'dúvida aberta' : 'dúvidas abertas'],
        ].map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.pupils}>
        {each.map((insight) => {
          const pupil = pupils.find((p) => p.id === insight.id)
          return (
            pupil && (
              <PupilBlock
                key={pupil.id}
                pupil={pupil}
                insight={insight}
                rename={(name) => update((all) => all.map((p) => (p.id === pupil.id ? { ...p, name } : p)))}
                archive={() => {
                  tap()
                  setRemoved(undefined)
                  update((all) => all.map((p) => (p.id === pupil.id ? { ...p, archived: true } : p)))
                  setNotice('Pupilo arquivado. Ele está na prateleira Arquivados, na tela inicial.')
                }}
                remove={() => {
                  tap()
                  setNotice(undefined)
                  setRemoved({ pupil, index: pupils.findIndex((p) => p.id === pupil.id) })
                  update((all) => all.filter((p) => p.id !== pupil.id))
                }}
              />
            )
          )
        })}
      </div>

      <section className={styles.teaching} aria-label="Como Você Ensina">
        <h2>Como Você Ensina</h2>
        <ul>
          <li>
            <b>{teaching.facts}</b> {teaching.facts === 1 ? 'fato ensinado' : 'fatos ensinados'}, sendo <b>{teaching.how.spoken}</b>{' '}
            {teaching.how.spoken === 1 ? 'falado' : 'falados'}, <b>{teaching.how.typed}</b> {teaching.how.typed === 1 ? 'digitado' : 'digitados'} e{' '}
            <b>{teaching.how.pasted}</b> {teaching.how.pasted === 1 ? 'colado' : 'colados'}.
          </li>
          <li>
            <b>{teaching.corrected}</b> {teaching.corrected === 1 ? 'fato corrigido' : 'fatos corrigidos'} depois de ensinar.
          </li>
          <li>
            {teaching.asked === 0 ? (
              'Seus pupilos ainda não perguntaram por quê nem como.'
            ) : (
              <>
                Em <b>{teaching.answered}</b> de <b>{teaching.asked}</b> perguntas de “por quê” ou “como”, a sua resposta virou um fato novo.
              </>
            )}
          </li>
        </ul>
      </section>
      {toast}
    </PageShell>
  )
}
