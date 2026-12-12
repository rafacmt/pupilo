'use client'

import { useEffect, useState } from 'react'
import { wornBy } from '../../lib/badges'
import { type PupilRecord, sectionsOf } from '../../lib/pupils'
import { useBadges, usePreferences } from '../../lib/storage'
import { PupilFront } from '../stationery/Stationery'
import { coverColor } from './color'
import type { Seal } from './drawing'
import styles from './Still.module.css'
import { stillOf } from './stills'

/**
 * A still image of `pupil` in the chosen style, wearing its items, as a data URL; empty until it is drawn. The 3D
 * still loads three.js on first use, so a page that shows only drawn pupils never does. `seals` show on the drawn
 * style only.
 */
export function useStill(pupil: PupilRecord, seals: Seal[] = []): string {
  const [{ pupilStyle }] = usePreferences()
  const worn = wornBy(pupil, useBadges())
  const sections = sectionsOf(pupil)
  const [still, setStill] = useState('')
  const key = JSON.stringify([pupilStyle, pupil.color, sections, seals, worn])
  // biome-ignore lint/correctness/useExhaustiveDependencies: the still changes only with what `key` holds
  useEffect(() => {
    let live = true
    const color = coverColor(pupil.color)
    if (pupilStyle === 'drawn') setStill(stillOf(color, sections, seals, worn))
    else import('./3d/stills').then((m) => live && setStill(m.stillOf(color, sections, worn)))
    return () => {
      live = false
    }
  }, [key])
  return still
}

function Still3D({ pupil, className }: { pupil: PupilRecord; className?: string }) {
  const still = useStill(pupil)
  // biome-ignore lint/performance/noImgElement: a generated data URL, not an asset next/image could optimise
  return <span className={`${styles.avatar} ${className ?? ''}`}>{still && <img src={still} alt="" />}</span>
}

/** A pupil's small picture in lists and bars: the stationery front in the drawn style, Vini's notebook in 3D. */
export function PupilAvatar({ pupil, className }: { pupil: PupilRecord; className?: string }) {
  const [{ pupilStyle }] = usePreferences()
  return pupilStyle === 'drawn' ? <PupilFront sections={sectionsOf(pupil)} className={className} /> : <Still3D pupil={pupil} className={className} />
}
