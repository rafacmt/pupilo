'use client'

import { useRouter } from 'next/navigation'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { wornBy } from '../../lib/badges'
import { returningDoubts } from '../../lib/doubts'
import { isExample } from '../../lib/examples'
import { useText } from '../../lib/i18n'
import { reducedMotion } from '../../lib/preferences'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { useBadges, usePreferences, usePupils } from '../../lib/storage'
import { summarise } from '../insights/summary'
import { coverMarkup, thoughtIcon, thoughtMarkup } from '../pupil/drawing'
import { EXPRESSIONS, type Expression, easeFace, type Face, NEUTRAL } from '../pupil/reactions'
import { Page } from '../shell/Page'
import { Pill } from '../shell/Pill'
import { SHELF } from '../stationery/figures'
import { PupilBook, ShelfBoard, ShelfBook } from '../stationery/Stationery'
import { Button, ButtonLink } from '../ui/Button'
import { type Act, nextAct, nextDoubter } from './acts'
import { CoverFlow } from './CoverFlow'
import { CreatePupil } from './CreatePupil'
import styles from './Shelf.module.css'
import { type ShelfFilters, ShelfSearch, shown } from './ShelfSearch'

const TEXT = {
  pt: {
    open: (name: string, topic: string) => `Abrir ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`),
    doubts: (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`),
    example: 'Exemplo',
    createOne: 'Criar um pupilo',
    create: 'Novo pupilo',
    none: 'Nenhum pupilo encontrado.',
    clearAll: 'Limpar busca',
    shelf: 'Prateleira',
    review: 'Hora de revisar',
    back: (name: string, doubts: string) => `${name} voltou da prova com ${doubts}.`,
    reviewWith: (name: string) => `Revisar com ${name}`,
    archived: 'Arquivados',
  },
  en: {
    open: (name: string, topic: string) => `Open ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 open question' : `${n} open questions`),
    doubts: (n: number) => (n === 1 ? '1 question' : `${n} questions`),
    example: 'Example',
    createOne: 'Create a pupil',
    create: 'New pupil',
    none: 'No pupil found.',
    clearAll: 'Clear Search',
    shelf: 'Shelf',
    review: 'Time to review',
    back: (name: string, doubts: string) => `${name} came back from the exam with ${doubts}.`,
    reviewWith: (name: string) => `Review with ${name}`,
    archived: 'Archived',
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

const EXPRESSION_OF: Record<Act, Expression> = { whistle: 'whistling', sleep: 'sleepy', doubt: 'confused' }
const ACT_MS: Record<Act, number> = { whistle: 9000, sleep: 20000, doubt: 15000 }
/** How often the next pupil with open doubts shows them, whether or not the page is still, in ms. */
const DOUBT_EVERY_MS = 25000
/** How long the pointer and keys stay still before the pupils start, and how often one more may start. */
const IDLE_MS = 3000
const CUE_MS = 2000
/** The chance that one more pupil starts an act at each cue: about one every five seconds. */
const CUE_CHANCE = 0.4
/**
 * A pupil blinks on its own clock, every 2.5 to 6 seconds, now and then twice; the lid is shut during these spans, in
 * ms from the start of the blink. No two pupils blink within `BLINK_APART_MS` of each other, and none blinks during an act.
 */
const BLINK_GAP_MS = [2500, 6000]
const BLINKS = [
  [0, 140],
  [320, 460],
]
const TWICE = 0.25
const BLINK_APART_MS = 600
let lastBlink = 0

/**
 * Which pupil does what: while the page is still, now and then one pupil starts an act, while no other idle act runs,
 * so no two do the same at once, and any pointer or key wakes them all; and, still or not, the pupils with open doubts
 * take turns showing them, one at a time. Nothing starts with reduced motion.
 */
function useIdleActs(ids: string[], doubters: string[]) {
  const [acts, setActs] = useState<Record<string, Act>>({})
  const key = `${ids.join(' ')}|${doubters.join(' ')}`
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
      const kept = Object.fromEntries(Object.entries(current).filter(([, act]) => act === 'doubt'))
      if (Object.keys(kept).length !== Object.keys(current).length) set(kept)
    }
    const start = (id: string, act: Act) => {
      set({ ...current, [id]: act })
      ends.push(
        setTimeout(() => {
          if (current[id] !== act) return
          const { [id]: _, ...rest } = current
          set(rest)
        }, ACT_MS[act]),
      )
    }
    const cue = window.setInterval(() => {
      if (document.hidden || reducedMotion() || performance.now() - still < IDLE_MS || Math.random() > CUE_CHANCE) return
      // One idle act at a time, so most pupils stay free to blink.
      if (Object.values(current).some((act) => act !== 'doubt')) return
      const next = nextAct(current, ids)
      if (next) start(next.id, next.act)
    }, CUE_MS)
    let last: string | undefined
    const show = () => {
      if (document.hidden || reducedMotion()) return
      const id = nextDoubter(current, doubters, last)
      if (!id) return
      last = id
      start(id, 'doubt')
    }
    const first = window.setTimeout(show, IDLE_MS)
    const turn = window.setInterval(show, DOUBT_EVERY_MS)
    window.addEventListener('pointermove', wake, { passive: true })
    window.addEventListener('keydown', wake)
    return () => {
      clearInterval(cue)
      clearTimeout(first)
      clearInterval(turn)
      for (const end of ends) clearTimeout(end)
      window.removeEventListener('pointermove', wake)
      window.removeEventListener('keydown', wake)
    }
  }, [key])
  return acts
}

/** Lets a book's shadow stay on the board while the book lifts on hover: the CSS moves it down by as much, in its drawing's units. */
function keepShadow(book: HTMLElement) {
  const scale = book.querySelector<SVGGraphicsElement>('path[style*="stationery-halo"]')?.getScreenCTM()?.d
  if (scale) book.style.setProperty('--to-units', String(1 / scale))
}

function Book({ pupil, open, act, hover }: { pupil: PupilRecord; open: () => void; act?: Act; hover: (on: boolean) => void }) {
  const t = useText(TEXT)
  const slot = useRef<HTMLButtonElement>(null)
  const worn = wornBy(pupil, useBadges())
  const wearing = useRef(worn)
  wearing.current = worn
  const acting = useRef(act)
  const drawn = useRef(() => {})

  // The pupil's face on the cover: its eyes follow the pointer as the live pupil's do, and it plays its idle act.
  useEffect(() => {
    const face = slot.current?.querySelector('[data-face]')
    if (!face) return
    const cloud = slot.current?.querySelector('[data-bubble] svg')
    if (cloud) cloud.innerHTML = thoughtMarkup('question')
    const shown = { ...NEUTRAL, ...EXPRESSIONS.attentive }
    const look = { x: 0, y: 0 }
    const aim = { x: 0, y: 0 }
    let frame = 0
    let ticked = 0
    let moved = performance.now()
    let glance = 0
    let blinked = -Infinity
    let twice = false
    const tick = (now: number) => {
      const act = acting.current
      const glide = 1 - Math.exp(-Math.min(0.05, ticked ? (now - ticked) / 1000 : 1 / 60) / LOOK_LAG)
      ticked = now
      look.x += (aim.x - look.x) * glide
      look.y += (aim.y - look.y) * glide
      const expression = act ? EXPRESSION_OF[act] : 'attentive'
      easeFace(shown, expression, reducedMotion() ? 1 : 0.16)
      const target = { ...NEUTRAL, ...EXPRESSIONS[expression] }
      const easing = (Object.keys(NEUTRAL) as (keyof Face)[]).some((k) => Math.abs(target[k] - shown[k]) > 0.01)
      const blinks = BLINKS.slice(0, twice ? 2 : 1)
      const blinking = !act && now - blinked < blinks[blinks.length - 1][1]
      const lid = blinking && blinks.some(([from, to]) => now - blinked >= from && now - blinked < to) ? 1 : 0
      face.innerHTML = coverMarkup([], shown, lid, wearing.current, { look, talk: 0, t: now / 1000 })
      const bubble = slot.current?.querySelector<HTMLElement>('[data-bubble]')
      const cloud = bubble?.querySelector('svg')
      if (bubble) {
        // Only the question mark is redrawn: the puffs and the cloud stay, so their cascade in the CSS runs in and out.
        const icon = cloud?.querySelector('[data-icon]')
        if (act === 'doubt' && icon) icon.innerHTML = thoughtIcon('question', now / 1000)
        bubble.toggleAttribute('data-on', act === 'doubt')
      }
      const gliding = Math.abs(aim.x - look.x) + Math.abs(aim.y - look.y) > 0.002
      frame = gliding || easing || act || blinking ? requestAnimationFrame(tick) : 0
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
    const blink = () => {
      const now = performance.now()
      if (!acting.current && !document.hidden && !reducedMotion() && now - lastBlink > BLINK_APART_MS) {
        lastBlink = now
        blinked = now
        twice = Math.random() < TWICE
        draw()
      } else if (!acting.current && now - lastBlink <= BLINK_APART_MS) {
        // Another pupil just blinked: try again a moment after, not a whole gap later.
        blinkClock = window.setTimeout(blink, BLINK_APART_MS)
        return
      }
      blinkClock = window.setTimeout(blink, between(BLINK_GAP_MS))
    }
    let blinkClock = window.setTimeout(blink, between(BLINK_GAP_MS))
    tick(performance.now())
    window.addEventListener('pointermove', follow, { passive: true })
    return () => {
      window.removeEventListener('pointermove', follow)
      cancelAnimationFrame(frame)
      clearTimeout(glance)
      clearTimeout(blinkClock)
    }
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: redraws with what the pupil wears; `draw` reads it from a ref
  useEffect(() => drawn.current(), [JSON.stringify(worn)])

  useEffect(() => {
    acting.current = act
    drawn.current()
  }, [act])

  return (
    <button
      ref={slot}
      type="button"
      className={styles.slot}
      data-pupil={pupil.color}
      onClick={open}
      onPointerEnter={(event) => {
        keepShadow(event.currentTarget)
        hover(true)
      }}
      onPointerLeave={() => hover(false)}
      onFocus={() => hover(true)}
      onBlur={() => hover(false)}
      aria-label={`${t.open(pupil.name, pupil.topic)}${pupil.doubts.length && !pupil.archived ? `, ${t.openDoubts(pupil.doubts.length)}` : ''}`}
    >
      <ShelfBook spine={Boolean(pupil.archived)} sections={sectionsOf(pupil)} />
      <span className={styles.bubble} data-bubble aria-hidden="true">
        <svg viewBox="80 0 66 64" />
      </span>
    </button>
  )
}

/** The app's home screen, at /app: every pupil in this browser, standing on a shelf. */
export function Shelf() {
  const [pupils, update] = usePupils()
  const [preferences] = usePreferences()
  const [creating, setCreating] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<ShelfFilters>({ doubts: false, levels: [] })
  const hover = (id: string) => (on: boolean) => setHovered((now) => (on ? id : now === id ? null : now))
  const acts = useIdleActs(pupils?.map((p) => p.id) ?? [], pupils?.filter((p) => p.doubts.length && !p.archived).map((p) => p.id) ?? [])
  const router = useRouter()
  const t = useText(TEXT)
  if (!pupils) return null
  const narrowed = query.trim() !== '' || filters.doubts || filters.levels.length > 0
  const shelved = pupils.filter((p) => !p.archived && shown(p, query, filters))
  const archived = pupils.filter((p) => p.archived && shown(p, query, filters))
  /** One wall shelf of pupils, in the oblique view: the main shelf with "Novo pupilo" at its end, or the archive. */
  const board = (list: PupilRecord[], withNew: boolean) => (
    <div
      className={styles.shelf}
      style={{ '--book': SHELF.book, '--below': SHELF.below, '--cap': SHELF.cap, '--count': list.length + (withNew ? 1 : 0) } as CSSProperties}
    >
      <div className={styles.books}>
        <ShelfBoard wall className={styles.board} />
        {list.map((p) => (
          <Book key={p.id} pupil={p} act={acts[p.id]} open={() => router.push(`/pupils/${p.id}`)} hover={hover(p.id)} />
        ))}
        {withNew && (
          <button
            type="button"
            className={styles.new}
            onClick={() => setCreating(true)}
            onPointerEnter={(event) => keepShadow(event.currentTarget)}
            onFocus={(event) => keepShadow(event.currentTarget)}
            aria-label={t.createOne}
          >
            <ShelfBook ghost />
          </button>
        )}
      </div>
      <div className={styles.labels}>
        {list.map((p) => (
          <div
            key={p.id}
            className={`${styles.label} small`}
            data-pupil={p.color}
            data-hover={hovered === p.id || undefined}
            onPointerEnter={() => hover(p.id)(true)}
            onPointerLeave={() => hover(p.id)(false)}
          >
            <b>{p.name}</b>
            <span className={`muted ${styles.topic}`}>{p.topic}</span>
            {isExample(p) && (
              <span className={styles.example}>
                <Pill>{t.example}</Pill>
              </span>
            )}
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
    <Page
      title={t.shelf}
      action={
        <ShelfSearch pupils={pupils} query={query} setQuery={setQuery} filters={filters} setFilters={setFilters} open={(id) => router.push(`/pupils/${id}`)} />
      }
    >
      {!narrowed && review && reviewed && (
        <section className={styles.review} data-pupil={review.color} aria-label={t.review}>
          <div>
            <span className={styles.eyebrow}>{t.review}</span>
            <h2>{review.topic}</h2>
            <p>{t.back(review.name, t.doubts(review.doubts))}</p>
            <ButtonLink variant="primary" href={`/pupils/${review.id}`}>
              {t.reviewWith(review.name)}
            </ButtonLink>
          </div>
          <PupilBook className={styles.still} />
        </section>
      )}

      {narrowed && !shelved.length && !archived.length ? (
        <div className={styles.none}>
          <p className="muted">{t.none}</p>
          <Button
            variant="quiet"
            onClick={() => {
              setQuery('')
              setFilters({ doubts: false, levels: [] })
            }}
          >
            {t.clearAll}
          </Button>
        </div>
      ) : preferences.turningShelf ? (
        <CoverFlow pupils={shelved} open={(id) => router.push(`/pupils/${id}`)} />
      ) : (
        (shelved.length > 0 || !narrowed) && board(shelved, !narrowed)
      )}

      {archived.length > 0 && (
        <section className={styles.archive} aria-labelledby="archive-title">
          <h2 id="archive-title">{t.archived}</h2>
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
