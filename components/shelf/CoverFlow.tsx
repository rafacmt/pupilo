'use client'

import { type CSSProperties, type RefObject, useEffect, useRef, useState } from 'react'
import { tap } from '../../lib/haptic'
import { reducedMotion } from '../../lib/preferences'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { Icon } from '../icon/Icon'
import { coverColor } from '../pupil/color'
import { ThoughtBubble } from '../pupil/Pupil'
import { pageThickness } from '../pupil/reactions'
import { flatStill, paintStill } from '../pupil/stills'
import styles from './CoverFlow.module.css'

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)
const doubtBadge = (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`)

const RAMP = 3
const SIDE = 1
const REST = 0.4
const CLEAR = 0.2
const TIGHT = 0.35
const SLIDE = 0.55
const TURN_MS = 420

/** Where a notebook `place`s from the selected one sits on the turn, from -1 to 1: fully turned `RAMP` places away. */
const reachAt = (place: number) => Math.max(-1, Math.min(1, place / RAMP))

/**
 * Draws a notebook into its canvas turned toward the selected one: `reach` 0 faces the user, 1 is turned `SIDE`
 * radians to the left. `REST` undoes the three-quarter pose every still has. Without WebGL it shows the flat drawing.
 */
function paint(canvas: HTMLCanvasElement, pupil: PupilRecord, reach: number) {
  const color = coverColor(pupil.color)
  if (paintStill(canvas, color, sectionsOf(pupil), REST - reach * SIDE)) return
  const flat = new Image()
  flat.onload = () => canvas.getContext('2d')?.drawImage(flat, 0, 0, canvas.width, canvas.height)
  flat.src = flatStill(color)
}

/**
 * Turns each notebook toward the selected one over `TURN_MS`, easing out. Every frame draws the 3D notebook again at
 * the exact angle, so the turn has no steps; a new selection mid-turn starts from where each notebook is. With reduced
 * motion it goes straight to its new angle.
 */
function useTurn(row: RefObject<HTMLDivElement | null>, pupils: PupilRecord[], selected: number) {
  const reach = useRef<number[]>([])
  const drawn = useRef<PupilRecord[] | null>(null)
  useEffect(() => {
    const el = row.current
    if (!el) return
    // New pupil records (a doubt added, a fact noted) draw every notebook again, straight at its angle.
    if (drawn.current !== pupils) reach.current = []
    drawn.current = pupils
    const canvases = Array.from(el.querySelectorAll('canvas'))
    const target = pupils.map((_, i) => reachAt(i - selected))
    const from = pupils.map((_, i) => reach.current[i] ?? Number.NaN)
    const draw = (now: number[]) => {
      canvases.forEach((canvas, i) => {
        if (pupils[i] && !(Math.abs(now[i] - reach.current[i]) < 1e-4)) paint(canvas, pupils[i], now[i])
      })
      reach.current = now
    }
    if (reducedMotion() || from.some(Number.isNaN)) return draw(target)
    const start = performance.now()
    let frame = 0
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / TURN_MS)
      const eased = 1 - (1 - progress) ** 3
      draw(from.map((f, i) => f + (target[i] - f) * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [row, pupils, selected])
}

/** The row's inner width and a slot's width, measured, for the step between two notebooks. */
function useSize(row: RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState({ width: 0, slot: 0 })
  useEffect(() => {
    const el = row.current
    if (!el) return
    const measure = () => {
      const style = getComputedStyle(el)
      const slot = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0
      setSize({ width: el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), slot })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [row])
  return size
}

const SHOWN = 2600

/**
 * The pupil whose doubt bubble is open, one at a time: after 1 to 4 s one of the pupils with doubts wonders for a
 * moment, then every 6 to 11 s another, never the same one twice in a row when there is a choice.
 */
function useWondering(pupils: PupilRecord[]) {
  const [id, setId] = useState<string | null>(null)
  const doubting = pupils.filter((p) => p.doubts.length > 0).map((p) => p.id)
  const key = doubting.join()
  useEffect(() => {
    const ids = key ? key.split(',') : []
    if (!ids.length || reducedMotion()) return
    let last: string | null = null
    let timer: ReturnType<typeof setTimeout>
    const hide = () => {
      setId(null)
      timer = setTimeout(show, 6000 + Math.random() * 5000)
    }
    const show = () => {
      const choice = ids.length > 1 ? ids.filter((x) => x !== last) : ids
      last = choice[Math.floor(Math.random() * choice.length)]
      setId(last)
      timer = setTimeout(hide, SHOWN)
    }
    timer = setTimeout(show, 1000 + Math.random() * 3000)
    return () => {
      clearTimeout(timer)
      setId(null)
    }
  }, [key])
  return id
}

function Book({
  pupil,
  place,
  sliding,
  wondering,
  select,
  open,
}: {
  pupil: PupilRecord
  place: number
  sliding: boolean
  wondering: boolean
  select: () => void
  open: () => void
}) {
  const selectOnly = useRef(false)
  const selected = place === 0
  return (
    <div
      className={styles.item}
      data-selected={selected || undefined}
      style={{ '--shift': Math.sign(place), zIndex: wondering ? 200 : 100 - Math.abs(place) } as CSSProperties}
    >
      <button
        type="button"
        className={styles.slot}
        onPointerDown={(e) => {
          selectOnly.current = !selected && (sliding || e.pointerType !== 'mouse')
        }}
        onPointerEnter={(e) => {
          if (!sliding && e.pointerType === 'mouse') select()
        }}
        onFocus={select}
        onClick={() => {
          if (selectOnly.current) {
            selectOnly.current = false
            select()
            return
          }
          tap()
          open()
        }}
        aria-label={`Abrir ${pupil.name}, ${pupil.topic}${pupil.doubts.length ? `, ${doubtLabel(pupil.doubts.length)}` : ''}`}
      >
        <canvas width={384} height={516} />
        <ThoughtBubble open={wondering} icon="doubt" />
      </button>
      <div className={`${styles.label} small`} aria-hidden={!selected || undefined}>
        <b>{pupil.name}</b>
        <span className={`muted ${styles.topic}`}>{pupil.topic}</span>
        {pupil.doubts.length > 0 && <span className={styles.doubt}>{doubtBadge(pupil.doubts.length)}</span>}
      </div>
    </div>
  )
}

/** Whether the window is a phone's width, the same breakpoint as the shelf's smaller slots. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const query = matchMedia('(max-width: 720px)')
    const update = () => setNarrow(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return narrow
}

/** The index of the notebook nearest the middle of the row, by layout. */
const nearest = (el: HTMLElement) => {
  const middle = el.scrollLeft + el.clientWidth / 2
  let best = 0
  Array.from(el.children as HTMLCollectionOf<HTMLElement>).forEach((item, i, all) => {
    const d = (x: HTMLElement) => Math.abs(x.offsetLeft + x.offsetWidth / 2 - middle)
    if (d(item) < d(all[best])) best = i
  })
  return best
}

/**
 * The shelf as a cover flow, a "Dev Tools" choice in "Preferências". The selected pupil faces the user and shows its
 * name, and the others turn toward it, more the further away.
 *
 * On a wide window every notebook stays where it stands: the row fits the board, the step between two notebooks
 * between `TIGHT` of a slot and a whole one, and the pupil under the pointer or with the focus, at first the middle
 * one, is selected. A click opens it; on a touch screen the first tap selects and the second opens.
 *
 * On a phone the selected pupil is the one in the middle: the row slides and snaps, `SLIDE` of a slot between two
 * notebooks, and the selected one comes forward with `CLEAR` of a slot of room on each side. A tap on another brings
 * it to the middle; a tap on the middle one opens it. The board there has no ends.
 */
export function CoverFlow({ pupils, open }: { pupils: PupilRecord[]; open: (id: string) => void }) {
  const row = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState(Math.floor((pupils.length - 1) / 2))
  const at = Math.min(selected, pupils.length - 1)
  const sliding = useNarrow()
  const { width, slot } = useSize(row)
  const wondering = useWondering(pupils)
  useTurn(row, pupils, at)
  const clear = sliding ? slot * CLEAR : 0
  const fit = pupils.length > 1 ? Math.min(slot, Math.max(slot * TIGHT, (width - slot) / (pupils.length - 1))) : slot
  const pitch = sliding ? slot * SLIDE : fit
  const toMiddle = (i: number, behavior: ScrollBehavior) => {
    const el = row.current
    const item = el?.children[i] as HTMLElement | undefined
    if (el && item) el.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - el.clientWidth / 2, behavior })
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: once the slot is measured or the layout changes, not on every selection
  useEffect(() => {
    if (slot) toMiddle(at, 'instant')
  }, [slot, sliding, pitch])
  useEffect(() => {
    const el = row.current
    if (!el || !sliding) return
    let frame = 0
    const settle = () => {
      frame = 0
      setSelected(nearest(el))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(settle)
    }
    el.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('scroll', schedule)
    }
  }, [sliding])
  return (
    <div className={styles.stage}>
      <div className={styles.row} ref={row} data-sliding={sliding || undefined} style={{ '--pitch': `${pitch}px`, '--clear': `${clear}px` } as CSSProperties}>
        {pupils.map((p, i) => (
          <Book
            key={p.id}
            pupil={p}
            place={i - at}
            sliding={sliding}
            wondering={p.id === wondering}
            select={() => (sliding ? toMiddle(i, reducedMotion() ? 'instant' : 'smooth') : setSelected(i))}
            open={() => open(p.id)}
          />
        ))}
      </div>
    </div>
  )
}

const SPINE = REST + Math.PI / 2 - 0.2
const SPINE_FACTS = 30

/** What an archived notebook is drawn with: never thinner than one of `SPINE_FACTS` facts, so its name fits on the spine. */
const archivedSections = (pupil: PupilRecord) => {
  const sections = sectionsOf(pupil)
  return { ...sections, facts: Math.max(sections.facts, SPINE_FACTS - sections.guesses) }
}

/** Turns one archived notebook between its spine and its cover over `TURN_MS`, easing out, from wherever it is. */
function useSpinTo(canvas: RefObject<HTMLCanvasElement | null>, pupil: PupilRecord, open: boolean) {
  const angle = useRef<number | null>(null)
  const drawn = useRef<PupilRecord | null>(null)
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const draw = (turn: number) => {
      angle.current = turn
      if (!paintStill(el, coverColor(pupil.color), archivedSections(pupil), turn)) {
        const flat = new Image()
        flat.onload = () => el.getContext('2d')?.drawImage(flat, 0, 0, el.width, el.height)
        flat.src = flatStill(coverColor(pupil.color))
      }
    }
    const target = open ? REST : SPINE
    const from = drawn.current === pupil ? angle.current : null
    drawn.current = pupil
    if (from === null || reducedMotion()) return draw(target)
    const start = performance.now()
    let frame = 0
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / TURN_MS)
      draw(from + (target - from) * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [canvas, pupil, open])
}

function Spine({ pupil, open, toggle, unarchive }: { pupil: PupilRecord; open: boolean; toggle: () => void; unarchive: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useSpinTo(canvas, pupil, open)
  return (
    <div
      className={`${styles.item} ${styles.archived}`}
      data-selected={open || undefined}
      data-pupil={pupil.color}
      style={{ '--thickness': pageThickness(archivedSections(pupil)) } as CSSProperties}
    >
      <button
        type="button"
        className={styles.slot}
        aria-expanded={open}
        aria-label={`${pupil.name}, ${pupil.topic}`}
        onClick={() => {
          tap()
          toggle()
        }}
      >
        <canvas ref={canvas} width={384} height={516} />
        <span className={styles.spineName} aria-hidden="true">
          {pupil.name}
        </span>
      </button>
      <div className={`${styles.label} small`} hidden={!open}>
        <b>{pupil.name}</b>
        <span className={`muted ${styles.topic}`}>{pupil.topic}</span>
        <button
          type="button"
          className={`tint ${styles.unarchive}`}
          onClick={() => {
            tap()
            unarchive()
          }}
        >
          <Icon name="unarchive" />
          Desarquivar
        </button>
      </div>
    </div>
  )
}

/**
 * The archived pupils on a board like the cover flow's, each the 3D notebook turned to show its spine, as thick as
 * what it was taught and never too thin for its name, written up the spine. A click turns that notebook to face the user, with its label and
 * the "Desarquivar" button; one is shown at a time.
 */
export function ArchiveFlow({ pupils, unarchive }: { pupils: PupilRecord[]; unarchive: (id: string) => void }) {
  const [shown, setShown] = useState<string | null>(null)
  return (
    <section className={`${styles.stage} ${styles.archiveStage}`} aria-label="Arquivados">
      <h2 className={`small muted ${styles.heading}`}>Arquivados</h2>
      <div className={`${styles.row} ${styles.archiveRow}`}>
        {pupils.map((p) => (
          <Spine
            key={p.id}
            pupil={p}
            open={p.id === shown}
            toggle={() => setShown(p.id === shown ? null : p.id)}
            unarchive={() => {
              setShown(null)
              unarchive(p.id)
            }}
          />
        ))}
      </div>
    </section>
  )
}
