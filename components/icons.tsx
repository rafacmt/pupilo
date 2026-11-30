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
  square: 'M5 5h14v14H5z',
  ring: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16z',
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  draw: 'M3 17c2.5-5 4.5-6 5.5-3s2.5 4 5 0 4.5-5 7.5-2',
  check: 'M6 12.5l4 4 8-9',
  stop: 'M8 8h8v8H8z',
  out: 'M8 16l8-8M9.5 8H16v6.5',
  down: 'M12 5v14M6 13l6 6 6-6',
  progress: 'M6 20v-6M12 20V5M18 20v-10',
  plus: 'M12 5v14M5 12h14',
  back: 'M19 12H5M11 6l-6 6 6 6',
  chevron: 'M9 6l6 6-6 6',
  sidebar: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9 4v16',
  volume: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  muted: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9.5l5 5M21 9.5l-5 5',
  more: 'M5 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2zM12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2zM19 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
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
