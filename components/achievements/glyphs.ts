import type { AchievementId } from '../../lib/achievements'

/**
 * One glyph per achievement: stroke-only paths on a 24 grid with round caps, the weight of the icon set.
 * The same paths draw the 2D seal and the cover's height map. None is a check, a cross or any other verdict.
 */
export const GLYPHS: Record<AchievementId, string> = {
  'first-fact': 'M9.5 8.5 12 6v9M7 19h10',
  facts: 'M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9 4v16M12.5 9H16M12.5 13H16',
  'why-answered': 'M5 9a3 3 0 1 1 4.8 2.4C8.7 12.2 8 13 8 14.5M8 18.5v.01M14 11h5M14 15h5',
  'own-words': 'M10 8c-2.4 1-4 3-4 5.5V16h4v-4H7.5M18 8c-2.4 1-4 3-4 5.5V16h4v-4h-2.5',
  spoken: 'M12 4a3 3 0 0 0-3 3v4a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v3',
  connected: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  corrected: 'M5 11a7 7 0 0 1 12.2-3.8L19 9M19 4.5V9h-4.5M19 13a7 7 0 0 1-12.2 3.8L5 15M5 19.5V15h4.5',
  'doubt-solved': 'M9 17.5h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  'no-doubts': 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1',
  'first-exam': 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h.01M12.5 8H15M9 12h.01M12.5 12H15M9 16h.01M12.5 16H15',
  'second-round': 'M9 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2M7 7h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
  'score-up': 'M4 17l5-5 3.5 3.5L20 8M14.5 8H20v5.5',
  perfect: 'M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM12 12h.01',
  'tried-to-trick': 'M15 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 7v7a4.5 4.5 0 0 1-9 0v-3l3 2.6',
  polymath:
    'M5 4h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM14 4h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 13h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM14 13h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z',
  'source-read': 'M12 6.5C10 5 7.5 4.5 4.5 4.5v13c3 0 5.5.5 7.5 2 2-1.5 4.5-2 7.5-2v-13c-3 0-5.5.5-7.5 2zM12 6.5v13',
  'sheet-printed': 'M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M7 14h10v7H7z',
  guess:
    'M6.5 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17.5 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 6c3.5 0 5.5 1.5 6.5 4M9 18c3.5 0 5.5-1.5 6.5-4',
}
