export const PREFERENCES_KEY = 'pupilo.preferences'

/** Settings kept in this browser. They change how the screens look and move, and nothing the pupil knows. */
export type Preferences = { motion: 'system' | 'reduce'; text: 'normal' | 'larger' }

export const DEFAULTS: Preferences = { motion: 'system', text: 'normal' }

/** The stored preferences over the defaults. A missing, broken or unknown value gives its default. */
export function parsePreferences(raw: string | null): Preferences {
  try {
    const stored = JSON.parse(raw ?? '{}')
    return { motion: stored.motion === 'reduce' ? 'reduce' : 'system', text: stored.text === 'larger' ? 'larger' : 'normal' }
  } catch {
    return DEFAULTS
  }
}

/** Run in the page head before the first paint, so a stored choice never flashes the default. */
export const APPLY_BEFORE_PAINT = `try{var p=JSON.parse(localStorage.getItem('${PREFERENCES_KEY}')||'{}'),d=document.documentElement;if(p.motion==='reduce')d.dataset.motion='reduce';if(p.text==='larger')d.dataset.text='larger'}catch(e){}`

/** Whether to keep still: the user chose "Reduzir" here, or the system asks for reduced motion. */
export const reducedMotion = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
