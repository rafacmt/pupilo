import { type RefObject, useEffect, useRef } from 'react'
import { reducedMotion } from '../../lib/preferences'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { coverColor } from './color'
import { BLINK_SECONDS, blink, type Expression, eased, easeFace, NEUTRAL, towards } from './reactions'
import { paintStill } from './stills'

const PAINTS = 4

/**
 * Brings a row of stills to life: each pupil blinks at its own times and its eyes and mouth follow the mouse, while its body
 * stays as it stands. `faces` gives the expression of a pupil that is doing something, by id, and its face eases into it. The row holds one `canvas` per pupil, in order, right after its still; a frame is drawn there only when
 * the face changed, a few pupils a frame, and the still is hidden once the canvas shows. `turns` holds how far each pupil is turned, in radians.
 * With reduced motion, or with no WebGL, the stills stay.
 */
export function useLiveStills(row: RefObject<HTMLElement | null>, pupils: PupilRecord[], faces: Record<string, Expression>, turns?: RefObject<number[]>) {
  const wanted = useRef(faces)
  useEffect(() => {
    wanted.current = faces
  }, [faces])
  useEffect(() => {
    const el = row.current
    if (!el || reducedMotion()) return
    const canvases = Array.from(el.querySelectorAll('canvas'))
    const stills = canvases.map((canvas) => canvas.previousElementSibling as HTMLElement)
    const start = performance.now() / 1000
    const shown = canvases.map(() => ({ x: 0, y: 0, blinkAt: start + 1 + Math.random() * 4, drawn: '', face: { ...NEUTRAL } }))
    let pointer: { x: number; y: number } | null = null
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') pointer = { x: e.clientX, y: e.clientY }
    }
    const onLeave = () => {
      pointer = null
    }
    let last = -1
    let first = 0
    let frame = requestAnimationFrame(function tick(ms) {
      const t = ms / 1000
      const frames = last < 0 ? 1 : Math.min(3, (t - last) * 60)
      const glance = eased(0.2, frames)
      last = t
      // A frame paints at most `PAINTS` pupils. The ones left out wait for the next frame, which starts with them.
      let painted = 0
      let waiting = -1
      for (let n = 0; n < canvases.length; n++) {
        const i = (first + n) % canvases.length
        const canvas = canvases[i]
        const pupil = pupils[i]
        const face = shown[i]
        if (!pupil) continue
        const expression = wanted.current[pupil.id] ?? 'attentive'
        easeFace(face.face, expression, eased(0.22, frames))
        const at = pointer && expression !== 'sleepy' ? towards(canvas.getBoundingClientRect(), pointer.x, pointer.y) : null
        face.x += ((at?.x ?? 0) - face.x) * glance
        face.y += ((at?.y ?? 0) - face.y) * glance
        const phase = (t - face.blinkAt) / BLINK_SECONDS
        if (phase >= 1) face.blinkAt = t + 2.4 + Math.random() * 2.6
        const lid = phase > 0 ? blink(phase) : 1
        const turn = turns?.current[i] ?? 0
        // The look moves in steps of a quarter of a pixel of the slot: finer ones would repaint the notebook for nothing.
        const pose = { lid: Math.round(lid * 20) / 20, x: Math.round(face.x * 25) / 25, y: Math.round(face.y * 18) / 18, face: face.face, expression, t }
        // A face that is easing, whistling or breathing in its sleep is painted again, 30 times a second at most.
        const moving = expression === 'whistling' || expression === 'sleepy' ? Math.round(t * 30) : 0
        const drawn = [pose.lid, pose.x, pose.y, turn, moving, ...Object.values(face.face).map((value) => value.toFixed(1))].join()
        if (drawn === face.drawn) continue
        if (painted === PAINTS) {
          if (waiting < 0) waiting = i
          continue
        }
        face.drawn = drawn
        painted++
        if (paintStill(canvas, coverColor(pupil.color), sectionsOf(pupil), turn, pose)) stills[i].style.visibility = 'hidden'
      }
      if (waiting >= 0) first = waiting
      frame = requestAnimationFrame(tick)
    })
    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
      canvases.forEach((canvas, i) => {
        stills[i].style.visibility = ''
        canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
      })
    }
  }, [row, pupils, turns])
}
