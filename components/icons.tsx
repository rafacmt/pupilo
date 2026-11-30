import { GLYPHS } from './achievements/glyphs'

/**
 * The product's icons outside the achievements: stroke-only paths on a 24 grid with round caps, drawn at 20px.
 * The last six carry the pupil's face (two dots and a smile) and are drawn larger, on the lesson's ways to teach.
 */
export const ICONS = {
  notebook: GLYPHS.facts,
  book: GLYPHS['source-read'],
  spoken: GLYPHS.spoken,
  linked: GLYPHS.connected,
  typed: 'M5 7h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM8 11h.01M12 11h.01M16 11h.01M9 14h6',
  shield: 'M12 3l7 3v5.5c0 4.2-2.8 7.6-7 9.5-4.2-1.9-7-5.3-7-9.5V6z',
  pencil: 'M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3',
  check: 'M6 12.5l4 4 8-9',
  stop: 'M8 8h8v8H8z',
  out: 'M8 16l8-8M9.5 8H16v6.5',
  down: 'M12 5v14M6 13l6 6 6-6',
  shelf: 'M3 20.5h18M5 6h3v11H5zM11 4h3v13h-3zM17 17l2.5-9',
  progress: 'M6 20v-6M12 20V5M18 20v-10',
  settings: 'M4 7h8M16 7h4M14 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 17h4M12 17h8M10 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  plus: 'M12 5v14M5 12h14',
  back: 'M19 12H5M11 6l-6 6 6 6',
  chevron: 'M9 6l6 6-6 6',
  sayWhat: 'M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7l-4 4v-4H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9.5 8.5v.01M14.5 8.5v.01M9.5 11.5c1.5 1.3 3.5 1.3 5 0',
  example: 'M12 3.5c3.2 3.8 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0c0-3.4 2.3-6.2 5.5-10zM10 12.5v.01M14 12.5v.01M10 15.2c1.2 1 2.8 1 4 0',
  why: 'M10 20.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM16.5 4.5a2 2 0 1 1 3 1.7c-.6.4-1 .9-1 1.6M18.5 10.8v.01M7.8 12.5v.01M12.2 12.5v.01M7.8 15.5c1.3 1.2 3.1 1.2 4.4 0',
  compare:
    'M7 13.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM14 6.5h5.5a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-.5.5H14a.5.5 0 0 1-.5-.5V7a.5.5 0 0 1 .5-.5zM8 17.5c2.5 1.8 5.5 1.8 8 0',
  steps: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10 7.5v.01M14 7.5v.01M10 10c1.2 1 2.8 1 4 0M9 14.5h6M9 17.5h4',
  speak:
    'M12 2.5A3.5 3.5 0 0 0 8.5 6v5.5a3.5 3.5 0 0 0 7 0V6A3.5 3.5 0 0 0 12 2.5zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M10.7 6.5v.01M13.3 6.5v.01M10.6 9.2c.9.7 1.9.7 2.8 0',
}

export function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}
