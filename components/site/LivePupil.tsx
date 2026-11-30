'use client'

import { type CSSProperties, useEffect, useRef, useState } from 'react'
import type { PupilEvent } from '../../lib/core/events'
import { pupilMarkup } from '../pupil/drawing'
import { Pupil, type PupilHandle } from '../pupil/Pupil'
import { NEUTRAL } from '../pupil/reactions'
import stationery from '../stationery/Stationery.module.css'
import styles from './Landing.module.css'

/** A new pupil: no fact, guess, doubt or exam, so no tab. */
const SECTIONS = { facts: 0, guesses: 0, doubts: 0, exam: null }

/**
 * The drawn pupil. The page carries a still drawing from the start, and the live pupil takes its place once the page
 * runs. In the hero it plays each `cue` the lesson scene gives it, and reacts again when the pointer comes over it. With `asleep` it is the blank notebook of the first run, which takes its colour and opens its eyes
 * when it scrolls into view.
 */
export function LivePupil({ asleep, cue }: { asleep?: boolean; cue?: PupilEvent[] }) {
  const [live, setLive] = useState(false)
  const [awake, setAwake] = useState(!asleep)
  const box = useRef<HTMLDivElement>(null)
  const character = useRef<PupilHandle>(null)
  const color = awake ? 'var(--pupil-orange)' : 'var(--pupil-blank)'

  useEffect(() => setLive(true), [])

  useEffect(() => {
    if (!live) return
    if (!asleep) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        setAwake(true)
        character.current?.play(['pupil.awoke'])
      },
      { threshold: 0.8 },
    )
    if (box.current) observer.observe(box.current)
    return () => observer.disconnect()
  }, [live, asleep])

  useEffect(() => {
    if (live && cue) character.current?.play(cue)
  }, [live, cue])

  return (
    <div ref={box} className={styles.live} onPointerEnter={() => awake && character.current?.play(['fact.added'])}>
      {live ? (
        <Pupil ref={character} color={color} sections={SECTIONS} asleep={asleep} className={styles.pupil} />
      ) : (
        <div className={`${stationery.figure} ${styles.pupil}`} style={{ '--pupil': color } as CSSProperties}>
          <svg
            viewBox="0 0 128 172"
            aria-hidden="true"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text
            dangerouslySetInnerHTML={{ __html: pupilMarkup(SECTIONS, [], asleep ? null : { ...NEUTRAL }) }}
          />
        </div>
      )}
    </div>
  )
}
