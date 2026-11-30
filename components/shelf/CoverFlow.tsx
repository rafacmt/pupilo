'use client'

import { type CSSProperties, type RefObject, useEffect, useRef, useState } from 'react'
import { tap } from '../../lib/haptic'
import { reducedMotion } from '../../lib/preferences'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { coverColor } from '../pupil/color'
import { ThoughtBubble } from '../pupil/Pupil'
import { stillOf } from '../pupil/stills'
import { useLiveStills } from '../pupil/useLiveStills'
import styles from './CoverFlow.module.css'

const doubtLabel = (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`)
const doubtBadge = (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`)

const RAMP = 3
const STEPS = 3
const MOST = RAMP * STEPS
const SIDE = 1
const REST = 0.4
const CLEAR = 0.2
const TIGHT = 0.35
const SLIDE = 0.55
/** The narrowest a name is drawn, in px: with less than this between two notebooks only the selected one's shows. */
const NAME = 96

/**
 * How far a notebook `place`s from the selected one is turned, in steps: the selected one faces the user and the turn
 * grows by `STEPS` a place, to the full `SIDE` radians `RAMP` places away. Positive turns toward the left.
 */
const stepAt = (place: number) => Math.max(-MOST, Math.min(MOST, place * STEPS))

/** How far a notebook turned `step` steps is drawn from its usual pose, in radians. `REST` undoes the three-quarter pose every still has by default. */
const turnOf = (step: number) => REST - (step / MOST) * SIDE

const still = (pupil: PupilRecord, step: number) => stillOf(coverColor(pupil.color), sectionsOf(pupil), turnOf(step))

/**
 * Turns each notebook toward the selected one. The 3D notebook is drawn again at each step on the way, one step a
 * frame, so its spine and depth turn with it; with reduced motion it goes straight to its new angle. Returns how far
 * each one is turned now, in radians.
 */
function useTurn(row: RefObject<HTMLDivElement | null>, pupils: PupilRecord[], selected: number) {
  const steps = useRef<number[]>([])
  const turns = useRef<number[]>([])
  useEffect(() => {
    const el = row.current
    if (!el) return
    const target = pupils.map((_, i) => stepAt(i - selected))
    const now = reducedMotion() ? [...target] : target.map((t, i) => steps.current[i] ?? t)
    let frame = 0
    const tick = () => {
      let moving = false
      el.querySelectorAll('img').forEach((img, i) => {
        if (now[i] !== target[i]) {
          now[i] += Math.sign(target[i] - now[i])
          moving = true
        }
        // A still hidden under its live canvas is not drawn again: the canvas turns by itself.
        if (img.style.visibility === 'hidden') return
        const src = still(pupils[i], now[i])
        if (img.src !== src) img.src = src
      })
      steps.current = now
      turns.current = now.map(turnOf)
      if (moving) frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [row, pupils, selected])
  return turns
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
  named,
  wondering,
  select,
  open,
}: {
  pupil: PupilRecord
  place: number
  sliding: boolean
  named: boolean
  wondering: boolean
  select: () => void
  open: () => void
}) {
  const [first] = useState(() => still(pupil, stepAt(place)))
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
        {/* biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise */}
        <img src={first} alt="" />
        <canvas />
        <ThoughtBubble open={wondering} icon="doubt" />
      </button>
      <div className={`${styles.label} small`} aria-hidden={!named || undefined}>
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
 * The shelf as a cover flow, a "Dev Tools" choice in "Preferências". The selected pupil faces the user and the others
 * turn toward it, more the further away. Every name shows, the selected one's in ink and the others' lighter, each as
 * wide as the step between two notebooks; under `NAME` px a step, only the selected one's shows.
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
  useLiveStills(row, pupils, useTurn(row, pupils, at))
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
      <div
        className={styles.row}
        ref={row}
        data-sliding={sliding || undefined}
        data-crowded={pitch < NAME || undefined}
        style={{ '--pitch': `${pitch}px`, '--clear': `${clear}px` } as CSSProperties}
      >
        {pupils.map((p, i) => (
          <Book
            key={p.id}
            pupil={p}
            place={i - at}
            sliding={sliding}
            named={i === at || !(sliding || pitch < NAME)}
            wondering={p.id === wondering}
            select={() => (sliding ? toMiddle(i, reducedMotion() ? 'instant' : 'smooth') : setSelected(i))}
            open={() => open(p.id)}
          />
        ))}
      </div>
    </div>
  )
}
