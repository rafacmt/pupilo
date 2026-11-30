import type { Step } from './core/steps'

const facts = (ns: number[]) => (ns.length === 1 ? `o fato ${ns[0]}` : `os fatos ${ns.slice(0, -1).join(', ')} e ${ns.at(-1)}`)

/** The line a finished step shows in the trail. It describes what was done, never whether what was taught is true. */
export function stepLabel(step: Step): string {
  switch (step.kind) {
    case 'asked':
      return 'Leu a pergunta'
    case 'noted':
      if (step.added.length) return `Anotou ${step.added.length === 1 ? '1 fato' : `${step.added.length} fatos`} · ${facts(step.added).replace(/^os? /, '')}`
      return step.removed ? 'Riscou do caderno' : 'Leu o que você escreveu'
    case 'looked':
      return step.facts.length ? `Achou ${facts(step.facts)}` : 'Não achou nada no caderno'
    case 'premises':
      return step.facts.length ? `Juntou ${facts(step.facts)}` : 'Não achou fatos para juntar'
    case 'calculated':
      return 'Fez uma conta'
    case 'concluded':
      return step.found ? 'Tirou uma conclusão' : 'Não chegou a uma conclusão'
    case 'checked':
      return 'Conferiu com o caderno'
    case 'wrote':
      return step.asking ? 'Pensou em uma pergunta' : 'Pensou no que dizer'
  }
}

/** Appends a step's line unless the trail already has it, since a trail line must be unique. */
export const withStep = (trail: string[], step: Step) => {
  const label = stepLabel(step)
  return trail.includes(label) ? trail : [...trail, label]
}
