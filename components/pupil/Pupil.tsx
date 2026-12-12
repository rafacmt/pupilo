'use client'

import dynamic from 'next/dynamic'
import type { ComponentProps } from 'react'
import { BARE, type Worn } from '../../lib/badges'
import { usePreferences } from '../../lib/storage'
import type { PupilHandle } from './Drawn'
import { IsoPupil } from './iso/IsoPupil'

export type { Seal, Thought } from './drawing'
export type { PupilHandle }

// three.js loads only for the 3D style, and only in the browser, where WebGL is.
const Pupil3D = dynamic(() => import('./3d/Pupil3D').then((m) => m.Pupil3D), { ssr: false })

/**
 * The live pupil, in the style chosen in "Ajustes › Aparência": Vini's 3D notebook or the drawn one, which is the iso
 * notebook from the studio (`iso/IsoPupil`). Both take the same props and the same handle; `asleep` and `seals` are drawn
 * by the drawn style only, and each style draws the items of `worn` it has.
 */
export function Pupil({
  worn = BARE,
  ...props
}: Omit<ComponentProps<typeof IsoPupil>, 'worn' | 'open' | 'owner' | 'stickerPlaces' | 'elastic'> & { worn?: Worn }) {
  const [{ pupilStyle }] = usePreferences()
  if (pupilStyle === 'drawn') return <IsoPupil worn={worn} {...props} />
  return <Pupil3D color={props.color} sections={props.sections} accessories={worn} ref={props.ref} className={props.className} />
}
