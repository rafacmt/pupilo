'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../../lib/preferences'
import { coverColor } from '../pupil/color'
import type { Pupil, PupilHandle } from '../pupil/Pupil'
import styles from './Landing.module.css'

/** A new pupil, as in the hero's still image, so the live pupil takes its place without a jump. */
const SECTIONS = { facts: 0, guesses: 0, doubts: 0, exam: null }

/**
 * The hero's pupil. A still image is in the page from the start; the 3D pupil loads after it and takes its place,
 * unless motion is reduced or the browser has no WebGL, where the still stays. Once in place it reacts as it does
 * in a lesson when a fact is noted and it asks a question, and again when the pointer comes over it.
 */
export function LivePupil() {
  const [live, setLive] = useState<{ Pupil: typeof Pupil; color: string } | null>(null)
  const [settled, setSettled] = useState(false)
  const character = useRef<PupilHandle>(null)

  useEffect(() => {
    if (reducedMotion() || !document.createElement('canvas').getContext('webgl')) return
    let mounted = true
    import('../pupil/Pupil').then((m) => mounted && setLive({ Pupil: m.Pupil, color: coverColor('orange') }))
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (!live) return
    const timer = setTimeout(() => {
      setSettled(true)
      character.current?.play(['fact.added', 'question.asked'])
    }, 400)
    return () => clearTimeout(timer)
  }, [live])

  return (
    <div className={styles.live} onPointerEnter={() => character.current?.play(['fact.added'])}>
      {!settled && <Image src="/site/pupil-hero.webp" alt="" width={800} height={1016} sizes="(max-width: 900px) 200px, 260px" preload />}
      {live && <live.Pupil ref={character} color={live.color} sections={SECTIONS} className={styles.canvas} />}
    </div>
  )
}
