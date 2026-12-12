import { summarise } from '../components/insights/summary'
import type { Locale } from './core/locale'
import { taught } from './core/notebook'
import { isExample, personalPupils } from './examples'
import { PASS, type PupilRecord, QUESTIONS } from './pupils'

/** The shapes the outer end of the four side tabs may have, with `en` the label in English. `flag` is the plain tab every pupil starts with. */
export const TAB_SHAPES = [
  { value: 'flag', label: 'Reto', en: 'Straight' },
  { value: 'swallow', label: 'Em V', en: 'V-cut' },
  { value: 'point', label: 'Em ponta', en: 'Pointed' },
  { value: 'round', label: 'Redondo', en: 'Round' },
] as const
export type TabShape = (typeof TAB_SHAPES)[number]['value']

/** How many stickers fit on the cover. */
export const MAX_STICKERS = 3

/** The items the user put on one pupil. */
export type Wearing = {
  glasses?: 'reading' | 'sun' | 'heart' | 'cat' | 'juliet'
  leather?: boolean
  stickers?: string[]
  tabs?: TabShape
  ribbon?: boolean
  teeth?: boolean
  patch?: boolean
  hat?: boolean
}
/** What the character draws: the choices, limited to the items the user's badges released. */
export type Worn = Required<Omit<Wearing, 'glasses'>> & { glasses: NonNullable<Wearing['glasses']> | null }
export const BARE: Worn = { glasses: null, leather: false, stickers: [], tabs: 'flag', ribbon: false, teeth: false, patch: false, hat: false }

/** Facts past this count earn no point: it is where the facts tab is full. */
export const FACT_POINTS = 40

type Progress = {
  facts: number
  spoken: number
  guesses: number
  corrected: number
  exams: number
  passed: number
  perfect: number
  learned: number
  points: number
}

/**
 * What one pupil's record counts towards points and achievements. It counts facts, never whether a fact is true:
 * a wrong fact earns the same as a right one. Pasted facts earn nothing, so filling the notebook from a paste does not pay.
 * Exams count only the first attempt of each round, as levels do: a review earns no point and no badge, and neither
 * does a question answered right on a review.
 */
export function progressOf(pupil: PupilRecord): Progress {
  const own = taught(pupil.notebook).filter((f) => f.how !== 'pasted')
  const scores = summarise([pupil]).pupils[0].scores
  const passed = scores.filter((s) => s >= PASS).length
  const perfect = scores.filter((s) => s === QUESTIONS).length
  const missed = new Set<string>()
  const learned = new Set((pupil.failed ?? []).filter((q) => q.learned).map((q) => q.question))
  let review = false
  for (const message of pupil.chat) {
    if (message.from === 'system' && (message.text.startsWith('Repetição da rodada') || message.text.startsWith('Review of round'))) review = true
    if (message.from === 'result') review = false
    if (message.from !== 'question' || message.question.ungraded) continue
    const { question, right } = message.question
    if (!right) missed.add(question)
    else if (missed.has(question) && !review) learned.add(question)
  }
  return {
    facts: own.length,
    spoken: own.filter((f) => f.how === 'spoken').length,
    guesses: pupil.notebook.filter((f) => f.from).length,
    corrected: pupil.corrected ?? 0,
    exams: scores.length,
    passed,
    perfect,
    learned: learned.size,
    points: Math.min(own.length, FACT_POINTS) + scores.length * 10 + passed * 10 + perfect * 10 + learned.size * 5,
  }
}

export const personalPoints = (pupils: PupilRecord[]) => personalPupils(pupils).reduce((total, pupil) => total + progressOf(pupil).points, 0)

export const TIERS = { bronze: 'Bronze', silver: 'Prata', gold: 'Ouro' } as const
export type Tier = keyof typeof TIERS
const TIERS_EN: Record<Tier, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' }

/** The name of a badge level in `locale`. */
export const tierName = (tier: Tier, locale: Locale = 'pt') => (locale === 'pt' ? TIERS : TIERS_EN)[tier]

type Achievement = {
  id: string
  title: string
  /** Set on a badge that is one of three levels of the same task; the medal of a badge with no levels is gold. */
  tier?: Tier
  how: string
  did: string
  reward: string
  wear: Wearing
  earned: (p: Progress) => boolean
  /** The badge's text in English. */
  en: { title: string; how: string; did: string; reward: string }
}

/**
 * The achievements. Each is a badge of the user, earned when one of their pupils reaches its mark, and each releases
 * one item every pupil may then wear. Four tasks have three levels, bronze, silver and gold, the same task done
 * more with the same pupil; three badges stand alone. Every badge has a name of its own. `how` says what earns a badge and `did` says the same once it
 * is earned. `wear` is the item as the pupil that earned it puts it on.
 */
export const ACHIEVEMENTS = [
  {
    id: 'facts-1',
    title: 'Primeiras linhas',
    tier: 'bronze',
    how: 'Ensinar 5 fatos a um pupilo',
    did: 'Ensinou 5 fatos a um pupilo',
    reward: 'Fita marca-página',
    wear: { ribbon: true },
    earned: (p) => p.facts >= 5,
    en: { title: 'First lines', how: 'Teach a pupil 5 facts', did: 'Taught a pupil 5 facts', reward: 'Bookmark ribbon' },
  },
  {
    id: 'facts-2',
    title: 'Caderno recheado',
    tier: 'silver',
    how: 'Ensinar 20 fatos ao mesmo pupilo',
    did: 'Ensinou 20 fatos ao mesmo pupilo',
    reward: 'Óculos de grau',
    wear: { glasses: 'reading' },
    earned: (p) => p.facts >= 20,
    en: { title: 'Packed notebook', how: 'Teach the same pupil 20 facts', did: 'Taught the same pupil 20 facts', reward: 'Reading glasses' },
  },
  {
    id: 'facts-3',
    title: 'Enciclopédia viva',
    tier: 'gold',
    how: 'Ensinar 40 fatos ao mesmo pupilo',
    did: 'Ensinou 40 fatos ao mesmo pupilo',
    reward: 'Adesivos de espaço',
    wear: { stickers: ['🪐'] },
    earned: (p) => p.facts >= FACT_POINTS,
    en: { title: 'Walking encyclopedia', how: 'Teach the same pupil 40 facts', did: 'Taught the same pupil 40 facts', reward: 'Space stickers' },
  },
  {
    id: 'exams-1',
    title: 'Frio na barriga',
    tier: 'bronze',
    how: 'Fazer uma prova com um pupilo',
    did: 'Fez uma prova com um pupilo',
    reward: 'Marcadores em outros formatos',
    wear: { tabs: 'swallow' },
    earned: (p) => p.exams >= 1,
    en: { title: 'Butterflies', how: 'Take an exam with a pupil', did: 'Took an exam with a pupil', reward: 'Tabs in other shapes' },
  },
  {
    id: 'exams-2',
    title: 'Casca grossa',
    tier: 'silver',
    how: 'Fazer 5 provas com o mesmo pupilo',
    did: 'Fez 5 provas com o mesmo pupilo',
    reward: 'Tapa-olho de pirata',
    wear: { patch: true },
    earned: (p) => p.exams >= 5,
    en: { title: 'Thick skin', how: 'Take 5 exams with the same pupil', did: 'Took 5 exams with the same pupil', reward: 'Pirate eye patch' },
  },
  {
    id: 'exams-3',
    title: 'Lenda da sala',
    tier: 'gold',
    how: 'Fazer 15 provas com o mesmo pupilo',
    did: 'Fez 15 provas com o mesmo pupilo',
    reward: 'Óculos Juliet',
    wear: { glasses: 'juliet' },
    earned: (p) => p.exams >= 15,
    en: { title: 'Class legend', how: 'Take 15 exams with the same pupil', did: 'Took 15 exams with the same pupil', reward: 'Juliet glasses' },
  },
  {
    id: 'passed-1',
    title: 'Passou de ano',
    tier: 'bronze',
    how: `Acertar ${PASS} de ${QUESTIONS} em uma prova`,
    did: `Acertou ${PASS} de ${QUESTIONS} em uma prova`,
    reward: 'Adesivos na capa',
    wear: { stickers: ['⭐'] },
    earned: (p) => p.passed >= 1,
    en: {
      title: 'Moved up a grade',
      how: `Get ${PASS} of ${QUESTIONS} right in an exam`,
      did: `Got ${PASS} of ${QUESTIONS} right in an exam`,
      reward: 'Cover stickers',
    },
  },
  {
    id: 'passed-2',
    title: 'Mão quente',
    tier: 'silver',
    how: 'Passar em 3 provas com o mesmo pupilo',
    did: 'Passou em 3 provas com o mesmo pupilo',
    reward: 'Gorrinho de Natal',
    wear: { hat: true },
    earned: (p) => p.passed >= 3,
    en: { title: 'On a roll', how: 'Pass 3 exams with the same pupil', did: 'Passed 3 exams with the same pupil', reward: 'Santa hat' },
  },
  {
    id: 'passed-3',
    title: 'Orgulho do mestre',
    tier: 'gold',
    how: 'Passar em 6 provas com o mesmo pupilo',
    did: 'Passou em 6 provas com o mesmo pupilo',
    reward: 'Capa de couro',
    wear: { leather: true },
    earned: (p) => p.passed >= 6,
    en: { title: "Teacher's pride", how: 'Pass 6 exams with the same pupil', did: 'Passed 6 exams with the same pupil', reward: 'Leather cover' },
  },
  {
    id: 'doubts-1',
    title: 'Agora vai',
    tier: 'bronze',
    how: 'Acertar em uma prova uma pergunta que o pupilo tinha errado',
    did: 'Acertou em uma prova uma pergunta que o pupilo tinha errado',
    reward: 'Óculos de coração',
    wear: { glasses: 'heart' },
    earned: (p) => p.learned >= 1,
    en: {
      title: 'This time',
      how: 'Get a question right in an exam that the pupil had gotten wrong',
      did: 'Got a question right in an exam that the pupil had gotten wrong',
      reward: 'Heart glasses',
    },
  },
  {
    id: 'doubts-2',
    title: 'Desata-nós',
    tier: 'silver',
    how: 'Resolver 3 dúvidas do mesmo pupilo',
    did: 'Resolveu 3 dúvidas do mesmo pupilo',
    reward: 'Óculos gatinho',
    wear: { glasses: 'cat' },
    earned: (p) => p.learned >= 3,
    en: { title: 'Knot untier', how: 'Solve 3 questions of the same pupil', did: 'Solved 3 questions of the same pupil', reward: 'Cat-eye glasses' },
  },
  {
    id: 'doubts-3',
    title: 'Sem pontas soltas',
    tier: 'gold',
    how: 'Resolver 6 dúvidas do mesmo pupilo',
    did: 'Resolveu 6 dúvidas do mesmo pupilo',
    reward: 'Óculos de sol',
    wear: { glasses: 'sun' },
    earned: (p) => p.learned >= 6,
    en: { title: 'No loose ends', how: 'Solve 6 questions of the same pupil', did: 'Solved 6 questions of the same pupil', reward: 'Sunglasses' },
  },
  {
    id: 'spoken',
    title: 'Papo reto',
    how: 'Ensinar 5 fatos falando com um pupilo',
    did: 'Ensinou 5 fatos falando com um pupilo',
    reward: 'Dentes de vampiro',
    wear: { teeth: true },
    earned: (p) => p.spoken >= 5,
    en: { title: 'Straight talk', how: 'Teach a pupil 5 facts by speaking', did: 'Taught a pupil 5 facts by speaking', reward: 'Vampire teeth' },
  },
  {
    id: 'detective',
    title: 'Ligou os pontos',
    how: 'Um pupilo guardar 3 conclusões que tirou sozinho',
    did: 'Um pupilo guardou 3 conclusões que tirou sozinho',
    reward: 'Adesivos de bichos',
    wear: { stickers: ['🐶'] },
    earned: (p) => p.guesses >= 3,
    en: {
      title: 'Connected the dots',
      how: 'Have a pupil keep 3 conclusions it drew on its own',
      did: 'A pupil kept 3 conclusions it drew on its own',
      reward: 'Animal stickers',
    },
  },
  {
    id: 'reviser',
    title: 'Pensando melhor',
    how: 'Trocar 3 fatos que você tinha ensinado a um pupilo',
    did: 'Trocou 3 fatos que tinha ensinado a um pupilo',
    reward: 'Adesivos de comida',
    wear: { stickers: ['🍕'] },
    earned: (p) => p.corrected >= 3,
    en: { title: 'On second thought', how: 'Change 3 facts you had taught a pupil', did: 'Changed 3 facts you had taught a pupil', reward: 'Food stickers' },
  },
] as const satisfies readonly Achievement[]
export type AchievementId = (typeof ACHIEVEMENTS)[number]['id']

/** The level of a badge. A badge with no levels has a gold medal and no level to name. */
export const tierOf = (id: AchievementId): Tier | undefined => (ACHIEVEMENTS as readonly Achievement[]).find((a) => a.id === id)?.tier

/** The glasses, each with its label in English and the badge that releases it. A pupil wears one pair at a time. */
export const GLASSES = [
  { value: 'reading', label: 'De grau', en: 'Reading', badge: 'facts-2' },
  { value: 'heart', label: 'De coração', en: 'Heart', badge: 'doubts-1' },
  { value: 'cat', label: 'Gatinho', en: 'Cat-eye', badge: 'doubts-2' },
  { value: 'sun', label: 'De sol', en: 'Sun', badge: 'doubts-3' },
  { value: 'juliet', label: 'Juliet', en: 'Juliet', badge: 'exams-3' },
] as const satisfies readonly { value: NonNullable<Wearing['glasses']>; label: string; en: string; badge: AchievementId }[]

/** The items a pupil has on or not, each with its label in English and the badge that releases it. */
export const EXTRAS = [
  { key: 'ribbon', label: 'Fita marca-página', en: 'Bookmark ribbon', badge: 'facts-1' },
  { key: 'teeth', label: 'Dentes de vampiro', en: 'Vampire teeth', badge: 'spoken' },
  { key: 'patch', label: 'Tapa-olho de pirata', en: 'Pirate eye patch', badge: 'exams-2' },
  { key: 'hat', label: 'Gorrinho de Natal', en: 'Santa hat', badge: 'passed-2' },
  { key: 'leather', label: 'Capa de couro', en: 'Leather cover', badge: 'passed-3' },
] as const satisfies readonly { key: 'ribbon' | 'teeth' | 'hat' | 'leather' | 'patch'; label: string; en: string; badge: AchievementId }[]

/** The sets of stickers, each with the badge that releases it. A closed list, so an imported file cannot bring any other text to the cover. */
export const STICKER_SETS = [
  { badge: 'passed-1', emoji: ['⭐', '🚀', '🌈', '🍀', '🎈', '🌻', '⚡', '🎨'] },
  { badge: 'detective', emoji: ['🐶', '🐱', '🦊', '🐼', '🐸', '🦉', '🐙', '🦋'] },
  { badge: 'reviser', emoji: ['🍕', '🍔', '🍩', '🍓', '🍉', '🥑', '🍪', '🧁'] },
  { badge: 'facts-3', emoji: ['🪐', '🌙', '☄️', '🛸', '👽', '🌍', '🔭', '✨'] },
] as const satisfies readonly { badge: AchievementId; emoji: readonly string[] }[]
export const STICKERS = STICKER_SETS.flatMap((set) => [...set.emoji])

/** One item a pupil may wear, the badge that releases it (none for what is always there) and whether it is still locked. */
export type Choice<V> = { value: V; label: string; en: string; badge?: AchievementId; locked: boolean }

/**
 * Every item each section of "Personalizar" offers, for the user's `badges`: the released ones first, then the locked
 * ones, each with the badge that releases it. The straight tab is always there.
 */
export function wardrobe(badges: AchievementId[]) {
  const sort = <V>(items: { value: V; label: string; en: string; badge?: AchievementId }[]): Choice<V>[] => {
    const all = items.map((item) => ({ ...item, locked: Boolean(item.badge && !badges.includes(item.badge)) }))
    return [...all.filter((c) => !c.locked), ...all.filter((c) => c.locked)]
  }
  return {
    tabs: sort(TAB_SHAPES.map((t) => ({ ...t, badge: t.value === 'flag' ? undefined : ('exams-1' as const) }))),
    glasses: sort(GLASSES.map((g) => ({ ...g }))),
    // ponytail: the leather cover is drawn only by the 3D style, which the app no longer offers, so it is not offered.
    extras: sort(EXTRAS.filter((e) => e.key !== 'leather').map((e) => ({ ...e, value: e.key }))),
    stickers: sort(STICKER_SETS.flatMap((set) => set.emoji.map((emoji) => ({ value: emoji, label: emoji, en: emoji, badge: set.badge })))),
  }
}

/** The stickers the user's badges released, in the order of the sets. */
export const stickersFor = (badges: AchievementId[]): string[] => STICKER_SETS.filter((set) => badges.includes(set.badge)).flatMap((set) => [...set.emoji])

/** The achievements this pupil's record reaches now. */
export const earnedBy = (pupil: PupilRecord): AchievementId[] => {
  if (isExample(pupil)) return []
  const progress = progressOf(pupil)
  return ACHIEVEMENTS.filter((a) => a.earned(progress)).map((a) => a.id)
}

/**
 * The user's badges, oldest first: the ones kept from before, in the order they were kept, then the ones a pupil
 * reaches now. A badge is never taken back, whether facts are removed or the pupil that earned it is deleted.
 * `kept` comes from the browser, so it is checked.
 */
export function badgesOf(pupils: PupilRecord[], kept: unknown = []): AchievementId[] {
  const ids = ACHIEVEMENTS.map((a) => a.id)
  const before = Array.isArray(kept) ? ids.filter((id) => kept.includes(id)).sort((a, b) => kept.indexOf(a) - kept.indexOf(b)) : []
  const now = new Set(pupils.flatMap(earnedBy))
  return [...before, ...ids.filter((id) => now.has(id) && !before.includes(id))]
}

/**
 * What a pupil wears once it puts on the items of the badges `fresh`: its own items with the new ones. Stickers it
 * already has stay, since a new set adds to the choice and replaces nothing.
 */
export function dressed(pupil: PupilRecord, fresh: AchievementId[]): Wearing {
  const wearing: Wearing = Object.assign({}, pupil.wearing, ...ACHIEVEMENTS.filter((a) => fresh.includes(a.id)).map((a) => a.wear))
  return pupil.wearing?.stickers?.length ? { ...wearing, stickers: pupil.wearing.stickers } : wearing
}

/**
 * What an exam gives a user who has `badges`: the line the conversation shows for each new badge, in `locale`, and
 * what the pupil that earned them wears from then on.
 */
export function award(pupil: PupilRecord, badges: AchievementId[], locale: Locale = 'pt'): { lines: string[]; wearing: Wearing } {
  const earned = earnedBy(pupil)
  const fresh = ACHIEVEMENTS.filter((a) => earned.includes(a.id) && !badges.includes(a.id))
  return {
    lines: fresh.map((a) => (locale === 'pt' ? `Insígnia · ${a.title} · ${a.reward}` : `Badge · ${a.en.title} · ${a.en.reward}`)),
    wearing: dressed(
      pupil,
      fresh.map((a) => a.id),
    ),
  }
}

/** What the character draws for this pupil: the items it was given, among the ones the user's badges released. */
export function wornBy(pupil: PupilRecord, badges: AchievementId[]): Worn {
  const chosen = pupil.wearing ?? {}
  const glasses = GLASSES.find((g) => g.value === chosen.glasses && badges.includes(g.badge))
  const allowed = stickersFor(badges)
  const on = Object.fromEntries(EXTRAS.map((e) => [e.key, badges.includes(e.badge) && chosen[e.key] === true])) as Pick<Worn, (typeof EXTRAS)[number]['key']>
  return {
    ...on,
    glasses: glasses?.value ?? null,
    stickers: (chosen.stickers ?? []).filter((emoji) => allowed.includes(emoji)).slice(0, MAX_STICKERS),
    tabs: badges.includes('exams-1') ? (chosen.tabs ?? 'flag') : 'flag',
  }
}
