'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  ACHIEVEMENTS,
  type AchievementId,
  EXTRAS,
  GLASSES,
  MAX_STICKERS,
  progressOf,
  stickersFor,
  TAB_SHAPES,
  TIERS,
  type Tier,
  tierOf,
  type Wearing,
  wornBy,
} from '../../lib/achievements'
import { tap } from '../../lib/haptic'
import { COLORS, type PupilRecord, QUESTIONS, sectionsOf } from '../../lib/pupils'
import { useBadges, usePupils } from '../../lib/storage'
import { exportPupil, fileName, importPupil, MAX_BYTES } from '../../lib/transfer'
import { Badge } from '../badge/Badge'
import { useDialog } from '../dialog/useDialog'
import { Icon } from '../icon/Icon'
import { PageShell } from '../onboarding/PageShell'
import { coverColor } from '../pupil/color'
import { BACK, stillOf } from '../pupil/stills'
import { Notebook } from '../room/Notebook'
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

function Still({ pupil, badges }: { pupil: PupilRecord; badges: AchievementId[] }) {
  // biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise
  return <img src={stillOf(coverColor(pupil.color), sectionsOf(pupil), wornBy(pupil, badges))} alt="" />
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

/**
 * Every badge in a grid. An earned one shows its medal and what the user did to earn it. One still ahead shows the
 * outline of a medal and how to earn it. Neither says what the badge releases.
 */
function AllBadges({ badges, close }: { badges: AchievementId[]; close: () => void }) {
  const { dismiss, props } = useDialog(close)
  return (
    <dialog {...props} className={styles.all} aria-labelledby="badges-title">
      <header>
        <h2 id="badges-title">Suas Conquistas</h2>
        <button type="button" className="close" aria-label="Fechar" onClick={dismiss}>
          <Icon name="close" />
        </button>
      </header>
      <ul className={styles.grid}>
        {ACHIEVEMENTS.map((a) => {
          const has = badges.includes(a.id)
          return (
            <li key={a.id}>
              <Badge id={a.id} earned={has} />
              <b className={has ? undefined : styles.ahead}>{a.title}</b>
              {tierOf(a.id) && <span className={styles.tier}>{TIERS[tierOf(a.id) as Tier]}</span>}
              <span className="muted small">{has ? a.did : a.how}</span>
            </li>
          )
        })}
      </ul>
    </dialog>
  )
}

/** How many of the latest badges the page shows before "Ver Todas". */
const LATEST = 3

/** The user's latest badges in a row, newest first, and the button that opens all of them. */
function Badges({ badges }: { badges: AchievementId[] }) {
  const [all, setAll] = useState(false)
  const latest = ACHIEVEMENTS.filter((a) => badges.slice(-LATEST).includes(a.id)).sort((a, b) => badges.indexOf(b.id) - badges.indexOf(a.id))
  return (
    <section className={styles.badges} aria-label="Suas Conquistas">
      <header>
        <div>
          <h2>Suas Conquistas</h2>
          <p className="muted small">
            {badges.length} de {ACHIEVEMENTS.length}
          </p>
        </div>
        <button type="button" className="quiet" onClick={() => setAll(true)}>
          Ver Todas
        </button>
      </header>
      {latest.length > 0 ? (
        <ul className={styles.latest}>
          {latest.map((a) => (
            <li key={a.id}>
              <Badge id={a.id} earned />
              <b>{a.title}</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Faça uma prova com um pupilo para ganhar a primeira.</p>
      )}
      {all && <AllBadges badges={badges} close={() => setAll(false)} />}
    </section>
  )
}

type Edit = Pick<PupilRecord, 'name' | 'color' | 'wearing'>

/** The pupil's name, cover colour and the items it wears, among the ones the user's badges released. Nothing changes until "Salvar". */
function EditPupil({ pupil, badges, save, close }: { pupil: PupilRecord; badges: AchievementId[]; save: (edit: Edit) => void; close: () => void }) {
  const { dismiss, props } = useDialog(close)
  const [name, setName] = useState(pupil.name)
  const [color, setColor] = useState(pupil.color)
  const [wearing, setWearing] = useState<Wearing>(pupil.wearing ?? {})
  const worn = wornBy({ ...pupil, wearing }, badges)
  const has = (id: AchievementId) => badges.includes(id)
  const glasses = GLASSES.filter((g) => has(g.badge))
  const extras = EXTRAS.filter((e) => has(e.badge))
  const stickers = stickersFor(badges)
  const still = (turn: number) => stillOf(coverColor(color), sectionsOf(pupil), worn, turn)
  const chip = (label: string, on: boolean, change: Wearing) => (
    <button
      key={label}
      type="button"
      className={styles.chip}
      aria-pressed={on}
      onClick={() => {
        tap()
        setWearing((w) => ({ ...w, ...change }))
      }}
    >
      {label}
    </button>
  )
  const items = (legend: string, chips: ReactNode) => (
    <fieldset className="field">
      <legend className="label">{legend}</legend>
      <div className={styles.chips}>{chips}</div>
    </fieldset>
  )

  return (
    <dialog {...props} className={styles.edit} data-pupil={color} aria-labelledby="edit-title">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          save({ name: name.trim(), color, wearing })
          dismiss()
        }}
      >
        <header>
          <h2 id="edit-title">Editar Pupilo</h2>
          <button type="button" className="close" aria-label="Fechar" onClick={dismiss}>
            <Icon name="close" />
          </button>
        </header>
        <div className={styles.looks}>
          {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
          <img src={still(0)} alt="" />
          {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
          {worn.stickers.length > 0 && <img src={still(BACK)} alt="" />}
        </div>
        <label className="field">
          <span className="label">Nome</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={16} />
        </label>
        <fieldset className="field">
          <legend className="label">Cor</legend>
          <div className={styles.swatches}>
            {COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                className={`tint ${styles.swatch}`}
                style={{ background: `var(--pupil-${c.name})` }}
                aria-label={c.label}
                aria-pressed={color === c.name}
                onClick={() => setColor(c.name)}
              />
            ))}
          </div>
        </fieldset>
        {has('exams-1') &&
          items(
            'Marcadores',
            TAB_SHAPES.map((t) => chip(t.label, worn.tabs === t.value, { tabs: t.value })),
          )}
        {glasses.length > 0 &&
          items(
            'Óculos',
            <>
              {chip('Sem Óculos', !worn.glasses, { glasses: undefined })}
              {glasses.map((g) => chip(g.label, worn.glasses === g.value, { glasses: g.value }))}
            </>,
          )}
        {extras.length > 0 &&
          items(
            'Acessórios',
            extras.map((e) => chip(e.label, worn[e.key], { [e.key]: !worn[e.key] })),
          )}
        {stickers.length > 0 &&
          items(
            `Adesivos na Contracapa, até ${MAX_STICKERS}`,
            stickers.map((emoji) => {
              const on = worn.stickers.includes(emoji)
              return chip(emoji, on, { stickers: on ? worn.stickers.filter((s) => s !== emoji) : [...worn.stickers, emoji].slice(-MAX_STICKERS) })
            }),
          )}
        {badges.length < ACHIEVEMENTS.length && <p className="muted small">Novas conquistas liberam mais itens.</p>}
        <footer>
          <button type="button" className="quiet" onClick={dismiss}>
            Cancelar
          </button>
          <button type="submit" className="primary" disabled={!name.trim()}>
            Salvar
          </button>
        </footer>
      </form>
    </dialog>
  )
}

function PupilBlock({
  pupil,
  insight,
  badges,
  edit,
  archive,
  remove,
}: {
  pupil: PupilRecord
  insight: PupilInsight
  badges: AchievementId[]
  edit: (edit: Edit) => void
  archive: () => void
  remove: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [menu, setMenu] = useState(false)
  const [reading, setReading] = useState(false)
  const router = useRouter()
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
          <Still pupil={pupil} badges={badges} />
        </div>

        <div>
          <h2>{pupil.name}</h2>
          <p className="muted small">
            {pupil.topic} · {count(insight.facts, 'fato', 'fatos')} · {count(progressOf(pupil).points, 'ponto', 'pontos')}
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
                  setEditing(true)
                }}
              >
                <Icon name="edit" />
                Editar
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

      {editing && <EditPupil pupil={pupil} badges={badges} save={edit} close={() => setEditing(false)} />}
      {reading && <Notebook pupil={pupil} fresh={[]} close={() => setReading(false)} openDoubt={() => router.push(`/pupils/${pupil.id}`)} />}
    </section>
  )
}

/** "Seu Conhecimento": what the records in this browser say about what the user taught and what is still open. */
export function Insights() {
  const [pupils, update] = usePupils()
  const badges = useBadges()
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
          {[0, 1, 2, 3, 4].map((i) => (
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
  const points = pupils.reduce((sum, p) => sum + progressOf(p).points, 0)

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
            <Still pupil={reviewed} badges={badges} />
          </div>
        </section>
      )}

      <dl className={styles.totals}>
        {[
          [totals.topics, totals.topics === 1 ? 'tema' : 'temas'],
          [totals.facts, totals.facts === 1 ? 'fato ensinado' : 'fatos ensinados'],
          [totals.exams, totals.exams === 1 ? 'prova feita' : 'provas feitas'],
          [totals.doubts, totals.doubts === 1 ? 'dúvida aberta' : 'dúvidas abertas'],
          [points, points === 1 ? 'ponto' : 'pontos'],
        ].map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <Badges badges={badges} />

      <div className={styles.pupils}>
        {each.map((insight) => {
          const pupil = pupils.find((p) => p.id === insight.id)
          return (
            pupil && (
              <PupilBlock
                key={pupil.id}
                pupil={pupil}
                insight={insight}
                badges={badges}
                edit={(change) => update((all) => all.map((p) => (p.id === pupil.id ? { ...p, ...change } : p)))}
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
