import type { PupilColor } from '../../lib/pupils'

/** The cover colour for a pupil, read from the design tokens so the character and the interface agree. */
export const coverColor = (name: PupilColor) => getComputedStyle(document.documentElement).getPropertyValue(`--pupil-${name}`).trim()
