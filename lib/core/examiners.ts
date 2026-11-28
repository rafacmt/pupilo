/** The three examiners, in a fixed order: the screen gives each a tone by its position. Names are shown in the interface. */
export const EXAMINERS = ['Professora Exata', 'Seu Porquê', 'Tia Exemplo'] as const

/** The examiner's position plus one, for its colour on screen; 1 for a name outside the list. */
export const toneOf = (examiner: string) => (EXAMINERS.indexOf(examiner as (typeof EXAMINERS)[number]) + 1 || 1) as 1 | 2 | 3
