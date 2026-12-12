import data from '../data/bncc/ciencias.json'
import { contentWords } from './core/vocabulary'

/** One skill (habilidade) of the BNCC, Brazil's national curriculum, as the MEC publishes it. */
export type BnccSkill = { code: string; stage: 'EF' | 'EM'; year: number | null; unit: string; text: string }

export const BNCC_SKILLS: BnccSkill[] = data.skills.map(({ code, stage, year, unit, text }) => ({ code, stage: stage as BnccSkill['stage'], year, unit, text }))

/**
 * Words written by the team, not by the MEC: school terms a skill covers without naming them, so a topic such as
 * "Fotossíntese" or "Fases da Lua" finds its skill. They only widen the match; the skill shown is the official text.
 */
const TERMS: Record<string, string> = {
  EF06CI02: 'reação química reagente',
  EF06CI05: 'célula membrana núcleo citoplasma organela',
  EF06CI11: 'crosta manto núcleo terrestre',
  EF06CI14: 'dia noite gnômon',
  EF07CI07: 'bioma amazônia cerrado caatinga pantanal pampa mata atlântica',
  EF07CI10: 'vacina vírus anticorpo imunidade',
  EF07CI13: 'aquecimento global gás carbônico',
  EF08CI04: 'quilowatt conta luz',
  EF08CI12: 'fase lua cheia nova crescente minguante eclipse',
  EF08CI13: 'estação verão inverno outono primavera',
  EF09CI01: 'estado físico fusão ebulição evaporação condensação solidificação sólido líquido gasoso',
  EF09CI03: 'átomo próton elétron nêutron molécula',
  EF09CI09: 'genética gene dominante recessivo',
  EF09CI11: 'evolução adaptação seleção natural',
  EF09CI14: 'planeta mercúrio vênus marte júpiter saturno urano netuno',
  EM13CNT105: 'ciclo carbono nitrogênio água',
  EM13CNT203: 'fotossíntese planta luz folha estômato gás oxigênio escuro respiração clorofila glicose cadeia teia alimentar produtor consumidor decompositor',
  EM13CNT204: 'gravidade gravitação órbita newton kepler',
}

/** Verbs and words every skill uses: they say what to do with a subject, not which subject. */
const GENERIC = new Set(
  `analisar avaliar comparar construir descrever discutir explicar identificar interpretar investigar justificar propor relacionar
  selecionar utilizar classificar caracterizar argumentar associar concluir deduzir demonstrar inferir planejar realizar representar
  diferentes base etc entre outros outras cotidiana cotidianas cotidianos situacoes acoes individuais coletivas importancia papel`.split(/\s+/),
)

/** The key two words match by: the word without a final "s", cut to seven letters ("elétricos" and "elétrica"). */
const key = (w: string) => w.replace(/s$/, '').slice(0, 7)

const keysOf = (text: string) =>
  new Set(
    contentWords(text)
      .filter((w) => !GENERIC.has(w))
      .map(key),
  )

const INDEX = BNCC_SKILLS.map((s) => ({ skill: s, keys: keysOf(`${s.text} ${TERMS[s.code] ?? ''}`) }))

/** How rare a key is among the skills: a word in one skill weighs more than one in twenty. */
const weight = (() => {
  const count = new Map<string, number>()
  for (const { keys } of INDEX) for (const k of keys) count.set(k, (count.get(k) ?? 0) + 1)
  return (k: string) => Math.log((INDEX.length + 1) / ((count.get(k) ?? 0) + 0.5))
})()

const MIN_SCORE = 3

/**
 * The BNCC skills a topic or an exam question is about, best first, at most `max`: the skills that share at least two
 * of its words (its one word, when it has one), each word weighed by how few skills use it. A skill scoring under half the best one is left out, and so is
 * any skill when nothing scores enough, so a topic outside the dataset gets no code rather than a wrong one. It reads
 * spelling only, never a model.
 */
export function bnccFor(text: string, max = 3): BnccSkill[] {
  const asked = keysOf(text)
  const needed = Math.min(2, asked.size)
  const scored = INDEX.map(({ skill, keys }) => {
    const shared = [...asked].filter((k) => keys.has(k))
    return { skill, shared: shared.length, score: shared.reduce((sum, k) => sum + weight(k), 0) }
  })
    .filter((s) => s.shared >= needed && s.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
  const best = scored[0]?.score ?? 0
  return scored
    .filter((s) => s.score >= best / 2)
    .slice(0, max)
    .map((s) => s.skill)
}

/** The skills behind the questions a pupil missed, each once, in the order the questions came. */
export function bnccGaps(missed: string[], max = 4): BnccSkill[] {
  const seen = new Map<string, BnccSkill>()
  for (const q of missed) for (const s of bnccFor(q, 2)) seen.set(s.code, s)
  return [...seen.values()].slice(0, max)
}
