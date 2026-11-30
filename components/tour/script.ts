import { linesFor } from '../../lib/core/lines'
import type { Locale } from '../../lib/core/locale'
import { usedFacts } from '../../lib/doubts'

const pt = {
  label: 'Como o Pupilo funciona',
  watch: 'Ver a demonstração',
  skip: 'Pular',
  previous: 'Anterior',
  next: 'Próximo',
  start: 'Começar',
  pause: 'Pausar',
  play: 'Continuar',
  step: (i: number, n: number) => `Passo ${i} de ${n}`,
  example: 'Demonstração, com um pupilo de exemplo',
  steps: ['Você ensina', 'Ele anota', 'Ele pergunta', 'A prova', 'As dúvidas'],
  captions: [
    'Você ensina um assunto ao pupilo, com as suas palavras.',
    'Ele anota cada fato num caderno numerado. É só isso que ele sabe.',
    'Ele pergunta só com palavras que você ensinou, e junta dois fatos num palpite.',
    'Examinadores testam o pupilo. Ele responde só com o caderno, e a nota mede o que você ensinou.',
    'O que ele não soube volta para você como dúvida. Você explica, e ele anota.',
  ],
  field: 'Explique para o Bolota…',
  you: 'A Lua não tem luz própria. Ela reflete a luz do Sol.',
  facts: ['A Lua não tem luz própria.', 'A Lua reflete a luz do Sol.', 'Na Lua cheia, as marés ficam mais altas.'],
  noted: (ns: number[]) => `Anotado no caderno · ${ns.map((n) => `fato ${n}`).join(', ')}`,
  question: 'Por que a Lua reflete a luz do Sol?',
  guess: 'Tenho um palpite: a luz da Lua é a luz do Sol (por causa do 1 e do 2). Tô certo?',
  guessRow: 'A luz da Lua é a luz do Sol.',
  guessFrom: 'palpite · fatos 1 e 2',
  notebook: 'Caderno do Bolota',
  counts: (facts: number, guesses: number) => `${facts} ${facts === 1 ? 'fato' : 'fatos'} · ${guesses} ${guesses === 1 ? 'palpite' : 'palpites'}`,
  exam: {
    question: 'De onde vem a luz da Lua?',
    answer: 'A Lua reflete a luz do Sol.',
    used: 'usou o fato 2',
    score: '4 de 6',
    round: 'Prova 1',
  },
  doubt: {
    question: 'O que acontece com as marés na Lua cheia?',
    explain: 'Na Lua cheia, as marés ficam mais altas.',
    actions: ['Explicar', 'Pular'],
  },
}

const en: typeof pt = {
  label: 'How Pupilo works',
  watch: 'Watch the demo',
  skip: 'Skip',
  previous: 'Previous',
  next: 'Next',
  start: 'Start',
  pause: 'Pause',
  play: 'Play',
  step: (i, n) => `Step ${i} of ${n}`,
  example: 'A demo, with an example pupil',
  steps: ['You teach', 'It takes notes', 'It asks', 'The exam', 'The questions'],
  captions: [
    'You teach the pupil a topic, in your own words.',
    'It writes each fact in a numbered notebook. That is all it knows.',
    'It asks only with words you taught, and joins two facts into a guess.',
    'Examiners test the pupil. It answers from the notebook alone, so the score measures what you taught.',
    'What it could not answer comes back to you as a question. You explain, and it takes a note.',
  ],
  field: 'Explain it to Bolota…',
  you: 'The Moon has no light of its own. It reflects the light of the Sun.',
  facts: ['The Moon has no light of its own.', 'The Moon reflects the light of the Sun.', 'At full Moon, the tides get higher.'],
  noted: (ns) => `Noted in the notebook · ${ns.map((n) => `fact ${n}`).join(', ')}`,
  question: 'Why does the Moon reflect the light of the Sun?',
  guess: 'I have a guess: the light of the Moon is the light of the Sun (because of 1 and 2). Am I right?',
  guessRow: 'The light of the Moon is the light of the Sun.',
  guessFrom: 'guess · facts 1 and 2',
  notebook: 'Bolota’s notebook',
  counts: (facts, guesses) => `${facts} ${facts === 1 ? 'fact' : 'facts'} · ${guesses} ${guesses === 1 ? 'guess' : 'guesses'}`,
  exam: {
    question: 'Where does the light of the Moon come from?',
    answer: 'The Moon reflects the light of the Sun.',
    used: 'used fact 2',
    score: '4 of 6',
    round: 'Exam 1',
  },
  doubt: {
    question: 'What happens to the tides at full Moon?',
    explain: 'At full Moon, the tides get higher.',
    actions: ['Explain', 'Skip'],
  },
}

/**
 * The scripted demo shown before the shelf: a lesson about the Moon, written by the team. The pupil's lines are the
 * app's own fixed lines (the receipt, the "nothing in the notebook" doubt) or taught words only, as `script.test.ts`
 * checks; the exam shows the pupil's answer and its grade, never an answer key or a criterion.
 */
export const TOUR = { pt, en }

/** The pupil's lines in the demo, in order: after facts 1 and 2, the question, after the doubt, after fact 3. */
export const pupilLines = (locale: Locale) => {
  const t = linesFor(locale)
  return { noted: t.NOTED[0], again: t.NOTED[1], none: usedFacts([], [], locale) }
}
