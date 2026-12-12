'use client'

import dynamic from 'next/dynamic'
import { type ComponentProps, useState } from 'react'
import { BARE, type Worn } from '../../lib/badges'
import { usePreferences } from '../../lib/storage'
import { DrawnPupil, type PupilHandle } from './Drawn'

import { IsoPupil } from './iso/IsoPupil'

export type { Seal, Thought } from './drawing'
export type { PupilHandle }

// Load the alternate scene only when selected.
const Pupil3D = dynamic(() => import('./3d/Pupil3D').then((m) => m.Pupil3D), { ssr: false })

/**
 * The live pupil, in the style chosen in "Ajustes › Aparência": Vini's 3D notebook or the isometric one. Both take the
 * same props and the same handle; `asleep` and `seals` are drawn by the isometric style only, and each style draws the
 * items of `worn` it has.
 */
export function Pupil({ worn = BARE, pokable, ...props }: Omit<ComponentProps<typeof DrawnPupil>, 'worn'> & { worn?: Worn; pokable?: boolean }) {
  const [{ pupilStyle }] = usePreferences()
  const [fallback, setFallback] = useState(false)
  if (pupilStyle === 'drawn')
    return fallback ? <DrawnPupil worn={worn} {...props} /> : <IsoPupil worn={worn} pokable={pokable} onUnavailable={setFallback} {...props} />
  return <Pupil3D color={props.color} sections={props.sections} accessories={worn} ref={props.ref} className={props.className} />
}
