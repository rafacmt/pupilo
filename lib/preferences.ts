import { type Locale, localeOf } from './core/locale'
import { RULINGS, type Ruling, SIZES, type Stroke } from './drawing'
import { AREAS, type Area } from './pupils'

export const PREFERENCES_KEY = 'pupilo.preferences'

/**
 * Settings kept in this browser. They change how the screens look (theme and text size) and move, which topics are suggested, and
 * whether teaching starts from the microphone. The routes receive the selected language.
 */
/** The text sizes of the preferences page, in percent of the browser's own size. A preference keeps the position in this list. */
export const TEXT_SIZES = [100, 110, 120, 130, 140]

export type Theme = 'system' | 'light' | 'dark'

export type Preferences = {
  theme: Theme
  motion: 'system' | 'reduce'
  text: number
  areas: Area[]
  teach: 'writing' | 'speaking'
  /** Whether the lesson already offered the settings card, which it does once in this browser. */
  settingsOffered: boolean
  /** "Modo Desenho": whether the lesson shows the button that attaches a drawing to a message. */
  drawing: boolean
  /** The paper behind a drawing on screen: plain, ruled, grid, dotted or a music staff. The drawing kept and sent is plain either way. */
  ruling: Ruling
  /** The size each drawing tool draws at, one of `SIZES`, kept apart for every tool. */
  sizes: Record<Stroke['tool'], number>
  /** "Som": short sounds when a fact is noted, for the pupil's exam answers, a medal or badge and the diploma. */
  sounds: boolean
  /** "Prateleira giratória", off unless the user turned it on in Em teste: the shelf as a row that turns toward the chosen pupil. Stored as `turningShelf`, so the `coverFlow` written while it was the default is not read. */
  turningShelf: boolean
  /** "Estilo do pupilo": the drawn notebook, the default, or Vini's 3D one. Every pupil on screen follows it. */
  pupilStyle: '3d' | 'drawn'
  /** The menu from 900px up: the full sidebar, or its rail of icons only. */
  sidebar: 'open' | 'rail'
  /** The language of every screen and of the pupil: until the user picks one, the browser's own. */
  locale: Locale
}

export const DEFAULTS: Preferences = {
  theme: 'system',
  motion: 'system',
  text: 0,
  areas: [],
  teach: 'writing',
  settingsOffered: false,
  drawing: true,
  ruling: 'ruled',
  sizes: { pen: 1, eraser: 1, rect: 1, circle: 1 },
  sounds: true,
  turningShelf: false,
  pupilStyle: 'drawn',
  sidebar: 'open',
  locale: 'pt',
}

/** The stored preferences over the defaults. A missing, broken or unknown value gives its default; the language's is the browser's. */
export function parsePreferences(raw: string | null, language = 'pt-BR'): Preferences {
  try {
    const stored = JSON.parse(raw ?? '{}')
    const areas: unknown[] = Array.isArray(stored.areas) ? stored.areas : []
    return {
      theme: stored.theme === 'light' || stored.theme === 'dark' ? stored.theme : 'system',
      motion: stored.motion === 'reduce' ? 'reduce' : 'system',
      // "larger" was the one larger size before there were five.
      text: stored.text === 'larger' ? 2 : Number.isInteger(stored.text) && stored.text in TEXT_SIZES ? stored.text : 0,
      areas: AREAS.flatMap((a) => (areas.includes(a.value) ? [a.value] : [])),
      teach: stored.teach === 'speaking' ? 'speaking' : 'writing',
      settingsOffered: stored.settingsOffered === true,
      drawing: typeof stored.drawing === 'boolean' ? stored.drawing : DEFAULTS.drawing,
      ruling: RULINGS.includes(stored.ruling) ? stored.ruling : DEFAULTS.ruling,
      sizes: Object.fromEntries(
        Object.entries(DEFAULTS.sizes).map(([tool, size]) => [tool, SIZES.includes(stored.sizes?.[tool]) ? stored.sizes[tool] : size]),
      ) as Preferences['sizes'],
      sounds: typeof stored.sounds === 'boolean' ? stored.sounds : DEFAULTS.sounds,
      turningShelf: typeof stored.turningShelf === 'boolean' ? stored.turningShelf : DEFAULTS.turningShelf,
      pupilStyle: stored.pupilStyle === '3d' || stored.pupilStyle === 'drawn' ? stored.pupilStyle : DEFAULTS.pupilStyle,
      sidebar: stored.sidebar === 'rail' ? 'rail' : 'open',
      locale: stored.locale === 'pt' || stored.locale === 'en' ? stored.locale : localeOf(language),
    }
  } catch {
    return { ...DEFAULTS, locale: localeOf(language) }
  }
}

/** Run in the page head before the first paint, so a stored choice never flashes the default. */
export const APPLY_BEFORE_PAINT = `try{var p=JSON.parse(localStorage.getItem('${PREFERENCES_KEY}')||'{}'),d=document.documentElement;if(p.theme==='light'||p.theme==='dark')d.dataset.theme=p.theme;if(p.motion==='reduce')d.dataset.motion='reduce';var t=p.text==='larger'?2:p.text;if([1,2,3,4].indexOf(t)>=0)d.dataset.text=t;d.lang=(p.locale==='pt'||p.locale==='en'?p.locale:/^pt/i.test(navigator.language)?'pt':'en')==='pt'?'pt-BR':'en'}catch(e){}`

/** The language applied to the page, or Portuguese when rendering without a document. */
export const documentLocale = () => localeOf(typeof document === 'undefined' ? 'pt' : document.documentElement.lang || 'pt')

/** Whether to keep still: the user chose "Reduzir" here, or the system asks for reduced motion. */
export const reducedMotion = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
