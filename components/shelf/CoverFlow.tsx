'use client'

import { type CSSProperties, type RefObject, useEffect, useRef, useState } from 'react'
import { isExample } from '../../lib/examples'
import { useLocale, useText } from '../../lib/i18n'
import { missionLine, missionOf } from '../../lib/levels'
import { reducedMotion } from '../../lib/preferences'
import type { PupilRecord } from '../../lib/pupils'
import { useStill } from '../pupil/Still'
import styles from './CoverFlow.module.css'

const TEXT = {
  pt: {
    open: (name: string, topic: string) => `Abrir ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`),
    doubts: (n: number) => (n === 1 ? '1 dúvida' : `${n} dúvidas`),
    example: 'Exemplo',
  },
  en: {
    open: (name: string, topic: string) => `Open ${name}, ${topic}`,
    openDoubts: (n: number) => (n === 1 ? '1 open question' : `${n} open questions`),
    doubts: (n: number) => (n === 1 ? '1 question' : `${n} questions`),
    example: 'Example',
  },
}

const RAMP = 3
const CLEAR = 0.2
const TIGHT = 0.35
const SLIDE = 0.55

/** How far a notebook `place`s from the selected one has stepped back, from 0 to 1: fully back `RAMP` places away. */
const farAt = (place: number) => Math.min(1, Math.abs(place) / RAMP)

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

function Book({ pupil, place, sliding, select, open }: { pupil: PupilRecord; place: number; sliding: boolean; select: () => void; open: () => void }) {
  const selectOnly = useRef(false)
  const still = useStill(pupil)
  const t = useText(TEXT)
  const locale = useLocale()
  const selected = place === 0
  return (
    <div
      className={styles.item}
      data-selected={selected || undefined}
      style={{ '--shift': Math.sign(place), '--far': farAt(place), zIndex: 100 - Math.abs(place) } as CSSProperties}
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
          open()
        }}
        aria-label={`${t.open(pupil.name, pupil.topic)}${pupil.doubts.length ? `, ${t.openDoubts(pupil.doubts.length)}` : ''}`}
      >
        {/* biome-ignore lint/performance/noImgElement: a data URL drawn in the browser, not an asset next/image could optimise */}
        {still && <img src={still} alt="" />}
      </button>
      <div className={`${styles.label} small`} aria-hidden={!selected || undefined}>
        <b>{pupil.name}</b>
        <span className={`muted ${styles.topic}`}>{isExample(pupil) ? `${t.example} · ${pupil.topic}` : pupil.topic}</span>
        <span className={styles.mission}>{missionLine(missionOf(pupil), pupil.name, locale)}</span>
        {pupil.doubts.length > 0 && <span className={styles.doubt}>{t.doubts(pupil.doubts.length)}</span>}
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
 * The shelf as a cover flow, an "Em teste" choice in "Ajustes". The selected pupil rises a little and shows its
 * name, and the others step back, smaller and paler the further away. The still is already drawn in isometric
 * view, so it is never turned: a turn of a flat picture reads as a skew, not as depth.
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
            select={() => (sliding ? toMiddle(i, reducedMotion() ? 'instant' : 'smooth') : setSelected(i))}
            open={() => open(p.id)}
          />
        ))}
      </div>
    </div>
  )
}
