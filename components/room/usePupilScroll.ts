import { type RefObject, useLayoutEffect, useRef } from 'react'
import { reducedMotion } from '../../lib/preferences'
import { pupilHeight, pupilPosition } from './pupilScroll'

/** The header and the chat share one live pupil so rotation and playback survive scrolling. */
export function usePupilScroll(log: RefObject<HTMLDivElement | null>) {
  const spacer = useRef<HTMLDivElement>(null)
  const flight = useRef<HTMLDivElement>(null)

  const timer = useRef(0)
  useLayoutEffect(() => () => clearTimeout(timer.current), [])

  useLayoutEffect(() => {
    const box = log.current
    const space = spacer.current
    const actor = flight.current
    const slot = actor?.parentElement
    if (!box || !space || !actor || !slot) return
    let frame = 0
    let geometry: { x: number; y: number; inset: number; height: number; width: number; target: number } | undefined
    const follow = () => {
      if (!geometry) return
      const { x, y, inset, height, width, target } = geometry
      const wasDocked = actor.hasAttribute('data-docked')
      const still = reducedMotion()
      const { dock, scale, lift } = pupilPosition(box.scrollTop, inset, height, wasDocked, still)
      if (dock !== wasDocked && actor.dataset.ready && !still) {
        actor.dataset.flying = ''
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => delete actor.dataset.flying, 450)
      }
      actor.toggleAttribute('data-docked', dock)
      actor.style.transform = dock ? `scale(${target})` : `translate(${x + (width * (1 - scale)) / 2}px, ${y - lift}px) scale(${scale})`
    }
    const measure = () => {
      if (!box.clientHeight) {
        actor.style.transform = ''
        actor.toggleAttribute('data-docked', true)
        actor.style.width = actor.style.height = '100%'
        geometry = undefined
        return
      }
      const style = getComputedStyle(box)
      const greeting = space.nextElementSibling?.getBoundingClientRect().height ?? 0
      const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom) + Number.parseFloat(style.rowGap)
      space.style.height = `${pupilHeight(innerHeight, box.clientHeight - padding - greeting)}px`
      const a = space.getBoundingClientRect()
      const b = slot.getBoundingClientRect()
      if (!a.width || !a.height) return
      const top = a.top + box.scrollTop
      geometry = {
        x: a.left - b.left,
        y: top - b.top,
        inset: top - box.getBoundingClientRect().top,
        height: a.height,
        width: a.width,
        target: b.width / a.width,
      }
      actor.style.width = `${a.width}px`
      actor.style.height = `${a.height}px`
      follow()
    }
    const scroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          follow()
        })
    }
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || actor.hasAttribute('data-docked')) return
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.clientHeight : 1
      box.scrollBy(0, event.deltaY * unit)
    }
    actor.addEventListener('wheel', wheel, { passive: false })
    measure()
    const ready = requestAnimationFrame(() => {
      follow()
      actor.dataset.ready = 'true'
      space.dataset.sized = ''
    })
    const observer = new ResizeObserver(measure)
    for (const element of [box, space, slot, space.nextElementSibling]) if (element) observer.observe(element)
    box.addEventListener('scroll', scroll)
    box.parentElement?.addEventListener('scroll', measure)
    return () => {
      cancelAnimationFrame(ready)
      cancelAnimationFrame(frame)
      observer.disconnect()
      actor.removeEventListener('wheel', wheel)
      box.removeEventListener('scroll', scroll)
      box.parentElement?.removeEventListener('scroll', measure)
    }
  })
  return { spacer, flight }
}
