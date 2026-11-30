import { AREAS, type Area } from './pupils'

export const PREFERENCES_KEY = 'pupilo.preferences'

/**
 * Settings kept in this browser. They change how the screens look and move, which topics are suggested, and
 * whether teaching starts from the microphone; none of them changes what the pupil knows or reaches a route.
 */
export type Preferences = {
  motion: 'system' | 'reduce'
  text: 'normal' | 'larger'
  areas: Area[]
  teach: 'writing' | 'speaking'
  /** Whether the lesson already offered the settings card, which it does once in this browser. */
  settingsOffered: boolean
  /** "Modo Desenho": whether the lesson shows the button that attaches a drawing to a message. */
  drawing: boolean
}

export const DEFAULTS: Preferences = { motion: 'system', text: 'normal', areas: [], teach: 'writing', settingsOffered: false, drawing: false }

/** The stored preferences over the defaults. A missing, broken or unknown value gives its default. */
export function parsePreferences(raw: string | null): Preferences {
  try {
    const stored = JSON.parse(raw ?? '{}')
    const areas: unknown[] = Array.isArray(stored.areas) ? stored.areas : []
    return {
      motion: stored.motion === 'reduce' ? 'reduce' : 'system',
      text: stored.text === 'larger' ? 'larger' : 'normal',
      areas: AREAS.flatMap((a) => (areas.includes(a.value) ? [a.value] : [])),
      teach: stored.teach === 'speaking' ? 'speaking' : 'writing',
      settingsOffered: stored.settingsOffered === true,
      drawing: stored.drawing === true,
    }
  } catch {
    return DEFAULTS
  }
}

/** Run in the page head before the first paint, so a stored choice never flashes the default. */
export const APPLY_BEFORE_PAINT = `try{var p=JSON.parse(localStorage.getItem('${PREFERENCES_KEY}')||'{}'),d=document.documentElement;if(p.motion==='reduce')d.dataset.motion='reduce';if(p.text==='larger')d.dataset.text='larger'}catch(e){}`

/** Whether to keep still: the user chose "Reduzir" here, or the system asks for reduced motion. */
export const reducedMotion = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
