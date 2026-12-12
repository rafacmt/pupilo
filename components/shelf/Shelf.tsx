'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { wornBy } from '../../lib/badges'
import { returningDoubts } from '../../lib/doubts'
import { isExample } from '../../lib/examples'
import { useLocale, useText } from '../../lib/i18n'
import { LEVELS, levelOf } from '../../lib/levels'
import { reducedMotion } from '../../lib/preferences'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { useBadges, usePreferences, usePupils } from '../../lib/storage'
import { LevelMark } from '../achievements/LevelMark'
import { summarise } from '../insights/summary'
import { coverMarkup } from '../pupil/drawing'
import { EXPRESSIONS, type Expression, easeFace, type Face, NEUTRAL } from '../pupil/reactions'
import { Page } from '../shell/Page'
import { SHELF } from '../stationery/figures'
import { PupilBook, ShelfBoard, ShelfBook } from '../stationery/Stationery'
import { type Act, nextAct } from './acts'
import { CoverFlow } from './CoverFlow'
import { CreatePupil } from './CreatePupil'
import styles from './Shelf.module.css'

const TEXT = {
  pt: {
    open: (name: string, topic: string) => `Abrir ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`),
    doubts: (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`),
    example: 'Exemplo',
    createOne: 'Criar um pupilo',
    create: 'Novo pupilo',
    shelf: 'Prateleira',
    review: 'Hora de revisar',
    back: (name: string, doubts: string) => `${name} voltou da prova com ${doubts}.`,
    reviewWith: (name: string) => `Revisar com ${name}`,
    archived: 'Arquivados',
    archivedHint: 'Para trazer um de volta, abra e use “Desarquivar” no menu “…”.',
  },
  en: {
    open: (name: string, topic: string) => `Open ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 open question' : `${n} open questions`),
    doubts: (n: number) => (n === 1 ? '1 question' : `${n} questions`),
    example: 'Example',
    createOne: 'Create a pupil',
    create: 'New pupil',
    shelf: 'Shelf',
    review: 'Time to review',
    back: (name: string, doubts: string) => `${name} came back from the exam with ${doubts}.`,
    reviewWith: (name: string) => `Review with ${name}`,
    archived: 'Archived',
    archivedHint: 'To bring one back, open it and use “Unarchive” in the “…” menu.',
  },
}

/** As in the live pupil: how far the eyes follow the pointer, and how long they take to catch up, in seconds. */
const FOLLOW = 0.85
const LOOK_LAG = 0.18
/**
 * How long the pointer rests before a pupil stops watching it, the range of waits between its glances, and how long
 * a glance lasts before it looks ahead again, in ms.
 */
const DISTRACT_MS = 3000
const GLANCE_GAP_MS = [5000, 14000]
const GLANCE_MS = [1200, 2400]

const EXPRESSION_OF: Record<Act, Expression> = { whistle: 'whistling', sleep: 'sleepy', blink: 'attentive' }
const ACT_MS: Record<Act, number> = { whistle: 5000, sleep: 9000, blink: 700 }
/** How long the pointer and keys stay still before the pupils start, and how often one more may start. */
const IDLE_MS = 8000
const CUE_MS = 4000
/** The chance that one more pupil starts an act at each cue: about one every half minute. */
const CUE_CHANCE = 0.15
/** Two quick blinks: the lid is shut during these spans, in ms from the start of the act. */
const BLINKS = [
  [0, 140],
  [320, 460],
]

/**
 * Which pupil does what while the page is still: now and then one more pupil starts an act no other pupil is doing,
 * so no two do the same at once, and any pointer or key wakes them all. Nothing starts with reduced motion.
 */
function useIdleActs(ids: string[]) {
  const [acts, setActs] = useState<Record<string, Act>>({})
  const key = ids.join(' ')
  // biome-ignore lint/correctness/useExhaustiveDependencies: restarts when the shelf's pupils change, read from `key`
  useEffect(() => {
    let still = performance.now()
    let current: Record<string, Act> = {}
    const ends: ReturnType<typeof setTimeout>[] = []
    const set = (next: Record<string, Act>) => {
      current = next
      setActs(next)
    }
    const wake = () => {
      still = performance.now()
      if (Object.keys(current).length) set({})
    }
    const cue = window.setInterval(() => {
      if (document.hidden || reducedMotion() || performance.now() - still < IDLE_MS || Math.random() > CUE_CHANCE) return
      const next = nextAct(current, ids)
      if (!next) return
      const { id, act } = next
      set({ ...current, [id]: act })
      ends.push(
        setTimeout(() => {
          if (current[id] !== act) return
          const { [id]: _, ...rest } = current
          set(rest)
        }, ACT_MS[act]),
      )
    }, CUE_MS)
    window.addEventListener('pointermove', wake, { passive: true })
    window.addEventListener('keydown', wake)
    return () => {
      clearInterval(cue)
      for (const end of ends) clearTimeout(end)
      window.removeEventListener('pointermove', wake)
      window.removeEventListener('keydown', wake)
    }
  }, [key])
  return acts
}

function Book({ pupil, open, act }: { pupil: PupilRecord; open: () => void; act?: Act }) {
  const t = useText(TEXT)
  const slot = useRef<HTMLButtonElement>(null)
  const worn = wornBy(pupil, useBadges())
  const wearing = useRef(worn)
  wearing.current = worn
  const acting = useRef({ act, since: 0 })
  const drawn = useRef(() => {})

  // The pupil's face on the cover: its eyes follow the pointer as the live pupil's do, and it plays its idle act.
  useEffect(() => {
    const face = slot.current?.querySelector('[data-face]')
    if (!face) return
    const shown = { ...NEUTRAL, ...EXPRESSIONS.attentive }
    const look = { x: 0, y: 0 }
    const aim = { x: 0, y: 0 }
    let frame = 0
    let ticked = 0
    let moved = performance.now()
    let glance = 0
    const tick = (now: number) => {
      const { act, since } = acting.current
      const glide = 1 - Math.exp(-Math.min(0.05, ticked ? (now - ticked) / 1000 : 1 / 60) / LOOK_LAG)
      ticked = now
      look.x += (aim.x - look.x) * glide
      look.y += (aim.y - look.y) * glide
      const expression = act ? EXPRESSION_OF[act] : 'attentive'
      easeFace(shown, expression, reducedMotion() ? 1 : 0.16)
      const target = { ...NEUTRAL, ...EXPRESSIONS[expression] }
      const easing = (Object.keys(NEUTRAL) as (keyof Face)[]).some((k) => Math.abs(target[k] - shown[k]) > 0.01)
      const lid = act === 'blink' && BLINKS.some(([from, to]) => now - since >= from && now - since < to) ? 1 : 0
      face.innerHTML = coverMarkup([], shown, lid, wearing.current, { look, talk: 0, t: now / 1000 })
      const gliding = Math.abs(aim.x - look.x) + Math.abs(aim.y - look.y) > 0.002
      frame = gliding || easing || act ? requestAnimationFrame(tick) : 0
      if (!frame) ticked = 0
    }
    const draw = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    drawn.current = draw
    const follow = (e: PointerEvent) => {
      const box = slot.current?.getBoundingClientRect()
      if (!box?.width || reducedMotion()) return
      moved = performance.now()
      aim.x = Math.tanh(((e.clientX - box.left) / box.width - 0.5) * 2) * FOLLOW
      aim.y = Math.tanh(((e.clientY - box.top) / box.height - 0.4) * 2) * FOLLOW
      draw()
    }
    // Once the pointer rests, the pupil looks ahead and, now and then, on its own clock, glances aside for a moment.
    const between = ([from, to]: number[]) => from + Math.random() * (to - from)
    const wander = () => {
      if (performance.now() - moved > DISTRACT_MS && !reducedMotion()) {
        aim.x = (Math.random() * 2 - 1) * FOLLOW
        aim.y = (Math.random() * 1.6 - 0.8) * FOLLOW
        draw()
        glance = window.setTimeout(() => {
          if (performance.now() - moved > DISTRACT_MS) {
            aim.x = 0
            aim.y = 0
            draw()
          }
          glance = window.setTimeout(wander, between(GLANCE_GAP_MS))
        }, between(GLANCE_MS))
        return
      }
      glance = window.setTimeout(wander, between(GLANCE_GAP_MS))
    }
    glance = window.setTimeout(wander, between(GLANCE_GAP_MS))
    tick(performance.now())
    window.addEventListener('pointermove', follow, { passive: true })
    return () => {
      window.removeEventListener('pointermove', follow)
      cancelAnimationFrame(frame)
      clearTimeout(glance)
    }
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: redraws with what the pupil wears; `draw` reads it from a ref
  useEffect(() => drawn.current(), [JSON.stringify(worn)])

  useEffect(() => {
    acting.current = { act, since: performance.now() }
    drawn.current()
  }, [act])

  return (
    <button
      ref={slot}
      type="button"
      className={styles.slot}
      data-pupil={pupil.color}
      onClick={open}
      aria-label={`${t.open(pupil.name, pupil.topic)}${pupil.doubts.length ? `, ${t.openDoubts(pupil.doubts.length)}` : ''}`}
    >
      <ShelfBook sections={sectionsOf(pupil)} />
    </button>
  )
}

/** The app's home screen, at /app: every pupil in this browser, standing on a shelf. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [preferences] = usePreferences()
  const [creating, setCreating] = useState(false)
  const acts = useIdleActs(pupils?.map((p) => p.id) ?? [])
  const router = useRouter()
  const locale = useLocale()
  const t = useText(TEXT)
  if (!pupils) return null
  const shelved = pupils.filter((p) => !p.archived)
  const archived = pupils.filter((p) => p.archived)
  /** One wall shelf of pupils, in the oblique view: the main shelf with "Novo pupilo" at its end, or the archive. */
  const board = (list: PupilRecord[], withNew: boolean) => (
    <div
      className={styles.shelf}
      style={{ '--book': SHELF.book, '--below': SHELF.below, '--cap': SHELF.cap, '--count': list.length + (withNew ? 1 : 0) } as CSSProperties}
    >
      <div className={styles.books}>
        <ShelfBoard wall className={styles.board} />
        {list.map((p) => (
          <Book key={p.id} pupil={p} act={acts[p.id]} open={() => router.push(`/pupils/${p.id}`)} />
        ))}
        {withNew && (
          <button type="button" className={styles.new} onClick={() => setCreating(true)} aria-label={t.createOne}>
            <ShelfBook ghost />
          </button>
        )}
      </div>
      <div className={styles.labels}>
        {list.map((p) => (
          <div key={p.id} className={`${styles.label} small`} data-pupil={p.color}>
            <b>
              <LevelMark level={levelOf(p)} label={locale === 'pt' ? LEVELS[levelOf(p) - 1].name : LEVELS[levelOf(p) - 1].en.name} />
              <span className={styles.name}>{p.name}</span>
            </b>
            <span className={`muted ${styles.topic}`}>{isExample(p) ? `${t.example} · ${p.topic}` : p.topic}</span>
          </div>
        ))}
        {withNew && <div className={`${styles.label} small muted`}>{t.create}</div>}
      </div>
    </div>
  )
  const back = shelved.filter((p) => returningDoubts(p)).sort((a, b) => b.doubts.length - a.doubts.length)[0]
  const review = summarise(back ? [back] : shelved).review
  const reviewed = review && pupils.find((p) => p.id === review.id)

  return (
    <Page title={t.shelf}>
      {review && reviewed && (
        <section className={styles.review} data-pupil={review.color} aria-label={t.review}>
          <div>
            <span className={styles.eyebrow}>{t.review}</span>
            <h2>{review.topic}</h2>
            <p>{t.back(review.name, t.doubts(review.doubts))}</p>
            <Link className="primary" href={`/pupils/${review.id}`}>
              {t.reviewWith(review.name)}
            </Link>
          </div>
          <PupilBook className={styles.still} />
        </section>
      )}

      {preferences.turningShelf ? <CoverFlow pupils={shelved} open={(id) => router.push(`/pupils/${id}`)} /> : board(shelved, true)}

      {archived.length > 0 && (
        <section className={styles.archive} aria-labelledby="archive-title">
          <h2 id="archive-title">{t.archived}</h2>
          <p className="muted small">{t.archivedHint}</p>
          {board(archived, false)}
        </section>
      )}

      {creating && (
        <CreatePupil
          close={() => setCreating(false)}
          create={(pupil) => {
            update((all) => [...all, pupil])
            router.push(`/pupils/${pupil.id}`)
          }}
        />
      )}
    </Page>
  )
}
