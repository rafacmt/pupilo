import { GLYPHS } from './achievements/glyphs'

/** The product's icons outside the achievements: stroke-only paths on a 24 grid with round caps, drawn at 20px. */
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
}

export function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}
