import type { Temperament } from './core/moves'
import type { Fact, Guess } from './core/notebook'
import type { Origin } from './origin'
import type { Attempt, ExamQuestion, Message, PupilColor, PupilRecord } from './pupils'

/**
 * One lesson turn as the room saves it. `facts` are the new taught facts, numbered after the notebook; `guess` is
 * the pupil's proposal, left pending; `kept` confirms the pending guess into the notebook. `reply` is each bubble.
 */
type Turn = { day: string; me: string; how: Origin; facts?: string[]; guess?: Guess; kept?: true; reply: string[] }
type Question = Pick<ExamQuestion, 'examiner' | 'question' | 'marked' | 'answer' | 'right'> & { options: number[] }
type Script = {
  id: string
  name: string
  color: PupilColor
  topic: string
  temperament: Temperament
  turns: Turn[]
  exam?: { day: string; started: string; questions: Question[]; said: string }
}
type Words = { noted: string; fact: string; guess: string }

const PT: Words = { noted: 'Anotado no caderno', fact: 'fato', guess: 'palpite' }
const EN: Words = { noted: 'Noted in the notebook', fact: 'fact', guess: 'guess' }

/** Whether `pupil` is one of the examples placed on a browser's first visit. An imported copy keeps the example prefix on its new id. */
export const isExample = (pupil: Pick<PupilRecord, 'id'>) => pupil.id.startsWith('exemplo-')

export const personalPupils = (pupils: PupilRecord[]) => pupils.filter((pupil) => !isExample(pupil))

function build(s: Script, w: Words): PupilRecord {
  const notebook: Fact[] = []
  const chat: Message[] = []
  let pending: Guess | null = null
  for (const t of s.turns) {
    const added: Fact[] = (t.facts ?? []).map((text, i) => ({ n: notebook.length + i + 1, text, how: t.how }))
    if (t.kept && pending) {
      added.push({ n: notebook.length + 1, ...pending })
      pending = null
    }
    notebook.push(...added)
    if (t.guess) pending = t.guess
    chat.push({ from: 'me', text: t.me })
    if (added.length) chat.push({ from: 'noted', text: `${w.noted} · ${added.map((f) => `${f.from ? w.guess : w.fact} ${f.n}`).join(', ')}` })
    chat.push(...t.reply.map((text) => ({ from: 'pupil' as const, text })))
  }
  const first = s.turns[0]
  const record: PupilRecord = {
    id: s.id,
    name: s.name,
    color: s.color,
    topic: s.topic,
    temperament: s.temperament,
    notebook,
    pending,
    chat,
    turn: s.turns.length,
    taughtTurns: s.turns.filter((t) => t.facts || t.kept).length,
    days: [...new Set(s.turns.map((t) => t.day))],
    context: { text: first.me, facts: (first.facts ?? []).map((_, i) => i + 1) },
    sealed: null,
    score: null,
    doubts: [],
  }
  if (!s.exam) return record
  const asked: ExamQuestion[] = s.exam.questions.map(({ options, ...q }, index) => ({
    ...q,
    index,
    alternatives: options.map((n) => ({ fact: n, text: notebook.find((f) => f.n === n)?.text ?? '' })),
  }))
  const failed = asked.filter((q) => !q.right)
  const score = asked.length - failed.length
  const attempt: Attempt = { round: 1, score, day: s.exam.day, author: 'team' }
  return {
    ...record,
    round: 1,
    score,
    attempts: [attempt],
    invited: true,
    failed,
    doubts: failed.map((q) => q.question),
    chat: [
      ...chat,
      { from: 'system', text: s.exam.started },
      ...asked.map((question) => ({ from: 'question' as const, question })),
      {
        from: 'result',
        results: asked.map((q) => q.right),
        known: asked.filter((q) => q.right).map((q) => q.question),
        rejected: failed.filter((q) => q.marked.length).map((q) => q.question),
        unknown: failed.filter((q) => !q.marked.length).map((q) => q.question),
        said: s.exam.said,
      },
    ],
  }
}

const PHOTOSYNTHESIS: Script = {
  id: 'exemplo-fotossintese',
  name: 'Clorofila',
  color: 'cyan',
  topic: 'Fotossíntese',
  temperament: 'curious',
  turns: [
    {
      day: '2026-11-26',
      me: 'Fotossíntese é como a planta fabrica o próprio alimento. Pra isso ela precisa de luz, porque a luz dá a energia.',
      how: 'typed',
      facts: ['Fotossíntese é como a planta fabrica o próprio alimento.', 'A planta precisa de luz, porque a luz dá a energia para fabricar o alimento.'],
      reply: ['Anotei. Agora eu sei 2 coisas.'],
    },
    {
      day: '2026-11-26',
      me: 'a planta pega o gás carbônico do ar',
      how: 'spoken',
      facts: ['A planta pega gás carbônico do ar.'],
      reply: ['Tá no caderno.', 'E o que a planta faz com o gás carbônico?'],
    },
    {
      day: '2026-11-26',
      me: 'Ela junta o gás carbônico com água e fabrica açúcar. O açúcar é o alimento dela.',
      how: 'typed',
      facts: ['A planta junta gás carbônico com água e fabrica açúcar.', 'O açúcar é o alimento da planta.'],
      reply: ['Guardei aqui.', 'Fiquei pensando: e se a luz sumisse, a planta fabricaria açúcar?'],
    },
    {
      day: '2026-11-26',
      me: 'A água vem da terra. Da terra a planta só tira água e sais minerais.',
      how: 'typed',
      facts: ['Da terra a planta só tira água e sais minerais.'],
      reply: ['Peraí, deixa eu anotar. Pronto.', 'Então da terra vem a água, e do ar vem o gás carbônico?'],
    },
    {
      day: '2026-11-27',
      me: 'isso e quando faz fotossíntese a planta solta oxigênio',
      how: 'spoken',
      facts: ['Na fotossíntese a planta solta oxigênio.'],
      reply: ['Tá, peguei.', 'Onde a planta solta o oxigênio?'],
    },
    {
      day: '2026-11-27',
      me: 'A fotossíntese acontece principalmente nas folhas. Elas têm clorofila, que é o pigmento verde que captura a luz.',
      how: 'typed',
      facts: ['A fotossíntese acontece principalmente nas folhas.', 'As folhas têm clorofila, o pigmento verde que captura a luz.'],
      guess: { text: 'a clorofila das folhas captura a luz que dá a energia para fabricar o alimento', from: [2, 9] },
      reply: ['Tenho um palpite: a clorofila das folhas captura a luz que dá a energia para fabricar o alimento (por causa do 2 e do 9). Tô certo?'],
    },
    { day: '2026-11-27', me: 'Isso mesmo!', how: 'typed', kept: true, reply: ['Legal! Guardei esse palpite no caderno.'] },
  ],
  exam: {
    day: '2026-11-27',
    started: 'A prova começou. Os especialistas perguntam e Clorofila responde só com o que está no caderno.',
    said: 'Terminei. Só uma ficou faltando. Me explica?',
    questions: [
      {
        examiner: 'Professora Exata',
        question: 'De onde vem a maior parte da massa de uma planta?',
        options: [1, 2, 3, 4],
        marked: [],
        answer: 'Isso eu ainda não sei.',
        right: false,
      },
      {
        examiner: 'Professora Exata',
        question: 'Em que parte da planta acontece a maior parte da fotossíntese?',
        options: [1, 2, 7, 8],
        marked: [8],
        answer: 'A fotossíntese acontece principalmente nas folhas.',
        right: true,
      },
      {
        examiner: 'Seu Porquê',
        question: 'Por que a planta precisa de luz?',
        options: [1, 2, 3, 4],
        marked: [2],
        answer: 'A planta precisa de luz, porque a luz dá a energia para fabricar o alimento.',
        right: true,
      },
      {
        examiner: 'Seu Porquê',
        question: 'Que gás a planta solta quando faz fotossíntese?',
        options: [1, 3, 4, 7],
        marked: [7],
        answer: 'Na fotossíntese a planta solta oxigênio.',
        right: true,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'O que a planta retira da terra?',
        options: [1, 2, 3, 6],
        marked: [6],
        answer: 'Da terra a planta só tira água e sais minerais.',
        right: true,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'Que alimento a planta fabrica para si mesma na fotossíntese?',
        options: [1, 2, 4, 5],
        marked: [4, 5],
        answer: 'A planta fabrica açúcar, e o açúcar é o alimento da planta.',
        right: true,
      },
    ],
  },
}

const MOON: Script = {
  id: 'exemplo-lua',
  name: 'Minguante',
  color: 'purple',
  topic: 'Fases da Lua',
  temperament: 'wary',
  turns: [
    {
      day: '2026-11-28',
      me: 'A Lua não tem luz própria, ela reflete a luz do Sol. E ela leva uns 29 dias pra passar por todas as fases.',
      how: 'typed',
      facts: ['A Lua não tem luz própria. Ela reflete a luz do Sol.', 'A Lua leva uns 29 dias para passar por todas as fases.'],
      reply: ['Anotei. Agora eu sei 2 coisas.'],
    },
    {
      day: '2026-11-28',
      me: 'As fases são nova, crescente, cheia e minguante.',
      how: 'typed',
      facts: ['As fases da Lua são nova, crescente, cheia e minguante.'],
      reply: ['Tá no caderno.', 'Qual vem depois da cheia?'],
    },
    {
      day: '2026-11-28',
      me: 'Depois da cheia vem a minguante. As fases acontecem por causa da sombra da Terra, que vai cobrindo a Lua.',
      how: 'spoken',
      facts: ['Depois da cheia vem a minguante.', 'As fases da Lua acontecem por causa da sombra da Terra, que vai cobrindo a Lua.'],
      reply: ['Guardei aqui.', 'Me bateu uma curiosidade: se a sombra da Terra sumisse, a Lua ficaria sempre cheia?'],
    },
    {
      day: '2026-11-28',
      me: 'Na Lua nova ela fica entre a Terra e o Sol, por isso quase não dá pra ver.',
      how: 'typed',
      facts: ['Na Lua nova a Lua fica entre a Terra e o Sol, por isso quase não dá para ver.'],
      guess: { text: 'a Lua passa pela nova, crescente, cheia e minguante em uns 29 dias', from: [2, 3] },
      reply: ['Tenho um palpite: a Lua passa pela nova, crescente, cheia e minguante em uns 29 dias (por causa do 2 e do 3). Tô certo?'],
    },
    { day: '2026-11-28', me: 'Isso, certinho', how: 'typed', kept: true, reply: ['Legal! Guardei esse palpite no caderno.'] },
  ],
  exam: {
    day: '2026-11-28',
    started: 'A prova começou. Os especialistas perguntam e Minguante responde só com o que está no caderno.',
    said: 'Terminei. Voltei com 3 dúvidas. Me explica?',
    questions: [
      {
        examiner: 'Professora Exata',
        question: 'A Lua tem luz própria?',
        options: [1, 2, 5, 6],
        marked: [1],
        answer: 'A Lua não tem luz própria. Ela reflete a luz do Sol.',
        right: true,
      },
      {
        examiner: 'Professora Exata',
        question: 'Quanto tempo a Lua leva para passar por todas as fases?',
        options: [2, 3, 5, 6],
        marked: [2],
        answer: 'A Lua leva uns 29 dias para passar por todas as fases.',
        right: true,
      },
      {
        examiner: 'Seu Porquê',
        question: 'Por que a Lua parece mudar de forma?',
        options: [1, 2, 5, 6],
        marked: [5],
        answer: 'As fases da Lua acontecem por causa da sombra da Terra, que vai cobrindo a Lua.',
        right: false,
      },
      {
        examiner: 'Seu Porquê',
        question: 'A sombra da Terra é o que causa as fases da Lua?',
        options: [2, 3, 5, 6],
        marked: [5],
        answer: 'Sim. As fases da Lua acontecem por causa da sombra da Terra.',
        right: false,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'Na Lua nova, por que quase não dá para ver a Lua?',
        options: [1, 3, 5, 6],
        marked: [6],
        answer: 'Na Lua nova a Lua fica entre a Terra e o Sol, por isso quase não dá para ver.',
        right: true,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'Onde a Lua está na Lua cheia?',
        options: [1, 3, 5, 6],
        marked: [],
        answer: 'Isso eu ainda não sei.',
        right: false,
      },
    ],
  },
}

const INTEREST: Script = {
  id: 'exemplo-juros',
  name: 'Centavo',
  color: 'orange',
  topic: 'Juros compostos',
  temperament: 'hasty',
  turns: [
    {
      day: '2026-11-29',
      me: 'Juros são o que você paga por usar o dinheiro de outra pessoa. Nos juros compostos, os juros de um mês entram na conta do mês seguinte.',
      how: 'typed',
      facts: ['Juros são o que você paga por usar o dinheiro de outra pessoa.', 'Nos juros compostos, os juros de um mês entram na conta do mês seguinte.'],
      reply: ['Anotei. Agora eu sei 2 coisas.'],
    },
    {
      day: '2026-11-29',
      me: 'por isso chamam de juros sobre juros',
      how: 'spoken',
      facts: ['Juros compostos também se chamam juros sobre juros.'],
      reply: ['Tá no caderno.', 'E se os juros dobrassem, a conta do mês seguinte ficaria maior?'],
    },
  ],
}

const PHOTOSYNTHESIS_EN: Script = {
  ...PHOTOSYNTHESIS,
  name: 'Chlorophyll',
  topic: 'Photosynthesis',
  turns: [
    {
      day: '2026-11-26',
      me: 'Photosynthesis is how a plant makes its own food. For that it needs light, because light gives it the energy.',
      how: 'typed',
      facts: ['Photosynthesis is how a plant makes its own food.', 'A plant needs light, because light gives the energy to make food.'],
      reply: ['Noted. Now I know 2 things.'],
    },
    {
      day: '2026-11-26',
      me: 'the plant takes carbon dioxide from the air',
      how: 'spoken',
      facts: ['A plant takes carbon dioxide from the air.'],
      reply: ["It's in my notebook.", 'And what does the plant do with the carbon dioxide?'],
    },
    {
      day: '2026-11-26',
      me: 'It joins the carbon dioxide with water and makes sugar. Sugar is its food.',
      how: 'typed',
      facts: ['A plant joins carbon dioxide with water and makes sugar.', 'Sugar is the food of the plant.'],
      reply: ['I kept that here.', 'I was wondering: what if the light vanished, would the plant still make sugar?'],
    },
    {
      day: '2026-11-26',
      me: 'Water comes from the soil. From the soil a plant only takes water and minerals.',
      how: 'typed',
      facts: ['From the soil a plant only takes water and minerals.'],
      reply: ['Wait, let me write that down. Done.', 'So water comes from the soil, and carbon dioxide comes from the air?'],
    },
    {
      day: '2026-11-27',
      me: 'yes and when it does photosynthesis the plant releases oxygen',
      how: 'spoken',
      facts: ['In photosynthesis a plant releases oxygen.'],
      reply: ['Okay, got it.', 'Where does the plant release the oxygen?'],
    },
    {
      day: '2026-11-27',
      me: 'Photosynthesis happens mostly in the leaves. They have chlorophyll, the green pigment that captures light.',
      how: 'typed',
      facts: ['Photosynthesis happens mostly in the leaves.', 'Leaves have chlorophyll, the green pigment that captures light.'],
      guess: { text: 'the chlorophyll in the leaves captures the light that gives the energy to make food', from: [2, 9] },
      reply: ['I have a guess: the chlorophyll in the leaves captures the light that gives the energy to make food (because of 2 and 9). Am I right?'],
    },
    { day: '2026-11-27', me: 'Exactly!', how: 'typed', kept: true, reply: ['Cool! I kept that guess in my notebook.'] },
  ],
  exam: {
    day: '2026-11-27',
    started: 'The exam has started. The experts ask and Chlorophyll answers only with what is in the notebook.',
    said: 'Done. Just one was missing. Can you explain it to me?',
    questions: [
      {
        examiner: 'Professora Exata',
        question: 'Where does most of the mass of a plant come from?',
        options: [1, 2, 3, 4],
        marked: [],
        answer: "I don't know that yet.",
        right: false,
      },
      {
        examiner: 'Professora Exata',
        question: 'In which part of the plant does most photosynthesis happen?',
        options: [1, 2, 7, 8],
        marked: [8],
        answer: 'Photosynthesis happens mostly in the leaves.',
        right: true,
      },
      {
        examiner: 'Seu Porquê',
        question: 'Why does a plant need light?',
        options: [1, 2, 3, 4],
        marked: [2],
        answer: 'A plant needs light, because light gives the energy to make food.',
        right: true,
      },
      {
        examiner: 'Seu Porquê',
        question: 'Which gas does a plant release when it does photosynthesis?',
        options: [1, 2, 3, 7],
        marked: [7],
        answer: 'In photosynthesis a plant releases oxygen.',
        right: true,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'What does a plant take from the soil?',
        options: [1, 2, 3, 6],
        marked: [6],
        answer: 'From the soil a plant only takes water and minerals.',
        right: true,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'What food does a plant make for itself in photosynthesis?',
        options: [1, 2, 4, 5],
        marked: [4, 5],
        answer: 'A plant makes sugar, and sugar is the food of the plant.',
        right: true,
      },
    ],
  },
}

const MOON_EN: Script = {
  ...MOON,
  name: 'Crescent',
  topic: 'Phases of the Moon',
  turns: [
    {
      day: '2026-11-28',
      me: "The Moon doesn't have its own light, it reflects the light of the Sun. And it takes about 29 days to go through all the phases.",
      how: 'typed',
      facts: ["The Moon doesn't have its own light. It reflects the light of the Sun.", 'The Moon takes about 29 days to go through all the phases.'],
      reply: ['Noted. Now I know 2 things.'],
    },
    {
      day: '2026-11-28',
      me: 'The phases are new, waxing, full and waning.',
      how: 'typed',
      facts: ['The phases of the Moon are new, waxing, full and waning.'],
      reply: ["It's in my notebook.", 'Which one comes after full?'],
    },
    {
      day: '2026-11-28',
      me: "After full comes waning. The phases happen because of the Earth's shadow, which keeps covering the Moon.",
      how: 'spoken',
      facts: ['After full comes waning.', "The phases of the Moon happen because of the Earth's shadow, which keeps covering the Moon."],
      reply: ['I kept that here.', "I'm curious about something: if the Earth's shadow vanished, would the Moon always be full?"],
    },
    {
      day: '2026-11-28',
      me: 'At new moon it sits between the Earth and the Sun, so you can barely see it.',
      how: 'typed',
      facts: ['At new moon the Moon sits between the Earth and the Sun, so you can barely see it.'],
      guess: { text: 'the Moon goes through new, waxing, full and waning in about 29 days', from: [2, 3] },
      reply: ['I have a guess: the Moon goes through new, waxing, full and waning in about 29 days (because of 2 and 3). Am I right?'],
    },
    { day: '2026-11-28', me: 'Yes, exactly', how: 'typed', kept: true, reply: ['Cool! I kept that guess in my notebook.'] },
  ],
  exam: {
    day: '2026-11-28',
    started: 'The exam has started. The experts ask and Crescent answers only with what is in the notebook.',
    said: 'Done. I came back with 3 questions. Can you explain them to me?',
    questions: [
      {
        examiner: 'Professora Exata',
        question: 'Does the Moon have its own light?',
        options: [1, 2, 5, 6],
        marked: [1],
        answer: "The Moon doesn't have its own light. It reflects the light of the Sun.",
        right: true,
      },
      {
        examiner: 'Professora Exata',
        question: 'How long does the Moon take to go through all the phases?',
        options: [2, 3, 5, 6],
        marked: [2],
        answer: 'The Moon takes about 29 days to go through all the phases.',
        right: true,
      },
      {
        examiner: 'Seu Porquê',
        question: 'Why does the Moon seem to change shape?',
        options: [1, 2, 5, 6],
        marked: [5],
        answer: "The phases of the Moon happen because of the Earth's shadow, which keeps covering the Moon.",
        right: false,
      },
      {
        examiner: 'Seu Porquê',
        question: "Is the Earth's shadow what causes the phases of the Moon?",
        options: [2, 3, 5, 6],
        marked: [5],
        answer: "Yes. The phases of the Moon happen because of the Earth's shadow.",
        right: false,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'At new moon, why can you barely see the Moon?',
        options: [1, 3, 5, 6],
        marked: [6],
        answer: 'At new moon the Moon sits between the Earth and the Sun, so you can barely see it.',
        right: true,
      },
      {
        examiner: 'Tia Exemplo',
        question: 'Where is the Moon at full moon?',
        options: [1, 3, 5, 6],
        marked: [],
        answer: "I don't know that yet.",
        right: false,
      },
    ],
  },
}

const INTEREST_EN: Script = {
  ...INTEREST,
  name: 'Penny',
  topic: 'Compound interest',
  turns: [
    {
      day: '2026-11-29',
      me: "Interest is what you pay for using someone else's money. With compound interest, one month's interest goes into the next month's sum.",
      how: 'typed',
      facts: ["Interest is what you pay for using someone else's money.", "With compound interest, one month's interest goes into the next month's sum."],
      reply: ['Noted. Now I know 2 things.'],
    },
    {
      day: '2026-11-29',
      me: "that's why they call it interest on interest",
      how: 'spoken',
      facts: ['Compound interest is also called interest on interest.'],
      reply: ["It's in my notebook.", "What if the interest doubled, would the next month's sum be bigger?"],
    },
  ],
}

/**
 * The example pupils a browser starts with, in each language: one taught well that passed its first exam, one
 * mid-way with open doubts from a wrong fact it was taught, and one just started. Written by the team in a
 * student's words; the test runs the pupil's word check over every line. No sealed exam, as in an exported file.
 */
export const EXAMPLES: Record<'pt' | 'en', PupilRecord[]> = {
  pt: [build(PHOTOSYNTHESIS, PT), build(MOON, PT), build(INTEREST, PT)],
  en: [build(PHOTOSYNTHESIS_EN, EN), build(MOON_EN, EN), build(INTEREST_EN, EN)],
}
