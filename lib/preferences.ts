export const PREFERENCES_KEY = 'pupilo.preferences'

/** Settings kept in this browser. They change how the screens look and move, and nothing the pupil knows. */
/** The text sizes of the preferences page, in percent of the browser's own size. A preference keeps the position in this list. */
export const TEXT_SIZES = [100, 110, 120, 130, 140]

export type Theme = 'system' | 'light' | 'dark'

export type Preferences = { theme: Theme; motion: 'system' | 'reduce'; text: number; drawing: boolean; coverFlow: boolean }

export const DEFAULTS: Preferences = { theme: 'system', motion: 'system', text: 0, drawing: false, coverFlow: true }

/** The stored preferences over the defaults. A missing, broken or unknown value gives its default. */
export function parsePreferences(raw: string | null): Preferences {
  try {
    const stored = JSON.parse(raw ?? '{}')
    return {
      theme: stored.theme === 'light' || stored.theme === 'dark' ? stored.theme : 'system',
      motion: stored.motion === 'reduce' ? 'reduce' : 'system',
      text: stored.text in TEXT_SIZES && Number.isInteger(stored.text) ? stored.text : 0,
      drawing: stored.drawing === true,
      coverFlow: stored.coverFlow !== false,
    }
  } catch {
    return DEFAULTS
  }
}

/** Run in the page head before the first paint, so a stored choice never flashes the default. */
export const APPLY_BEFORE_PAINT = `try{var p=JSON.parse(localStorage.getItem('${PREFERENCES_KEY}')||'{}'),d=document.documentElement;if(p.theme==='light'||p.theme==='dark')d.dataset.theme=p.theme;if(p.motion==='reduce')d.dataset.motion='reduce';if([1,2,3,4].indexOf(p.text)>=0)d.dataset.text=p.text}catch(e){}`

/** Whether to keep still: the user chose "Reduzir" here, or the system asks for reduced motion. */
export const reducedMotion = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
