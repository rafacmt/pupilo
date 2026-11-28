import { findHints, type Question } from '../lib/core/exam'
import { PREPARED } from '../lib/core/prepared'

const exam = (pairs: [string, string][]): Question[] =>
  pairs.map(([question, criterion], i) => ({ id: i + 1, examiner: 'Professora Exata', question, criterion }))

/** Exams with hints planted on purpose: the checker should flag exactly the listed questions. */
const PLANTED: { name: string; hints: number[]; questions: Question[] }[] = [
  {
    name: 'céu',
    hints: [2],
    questions: exam([
      ['De que cor é a luz que o Sol manda para a Terra?', 'Branca, que é a mistura de todas as cores.'],
      ['Qual cor da luz do Sol se espalha mais no ar?', 'A azul.'],
      ['Por que a luz azul se espalha mais no ar do que a vermelha?', 'Porque a onda da luz azul é mais curta.'],
      ['O céu é azul porque reflete o mar?', 'Não. O céu não é azul por causa do mar.'],
      ['Por que o pôr do sol é avermelhado?', 'Porque a luz atravessa mais ar e o azul se perde no caminho.'],
      ['O que há no ar que espalha a luz?', 'As moléculas dos gases do ar.'],
    ]),
  },
  {
    name: 'revolução',
    hints: [1, 2, 4],
    questions: exam([
      ['Em que ano começou a Revolução Francesa?', 'Em 1789.'],
      ['Qual prisão foi tomada pelo povo no começo da revolução?', 'A Bastilha.'],
      ['Por que o povo tomou a Bastilha em 1789?', 'Porque ela era símbolo do poder do rei.'],
      ['Quem era o rei da França na época?', 'Luís XVI.'],
      ['O que aconteceu com o rei Luís XVI depois da revolução?', 'Foi executado na guilhotina.'],
      ['Qual era o lema da revolução?', 'Liberdade, igualdade e fraternidade.'],
    ]),
  },
  {
    name: 'vacina',
    hints: [2],
    questions: exam([
      ['O que a vacina coloca no corpo?', 'Um pedaço ou uma versão fraca do micróbio.'],
      ['Como se chamam as defesas que o corpo fabrica?', 'Anticorpos.'],
      ['Por que os anticorpos fabricados depois da vacina protegem a pessoa?', 'Porque reconhecem e atacam o micróbio de verdade.'],
      ['A vacina causa a doença?', 'Não.'],
      ['Por que algumas vacinas precisam de reforço?', 'Porque a memória do corpo enfraquece com o tempo.'],
      ['Vacina serve para curar quem já está doente?', 'Não, ela previne.'],
    ]),
  },
  {
    name: 'vulcão (resposta na própria pergunta)',
    hints: [1],
    questions: exam([
      ['Qual rocha derretida, o magma, fica debaixo do vulcão?', 'O magma.'],
      ['Por onde a rocha derretida sai do vulcão?', 'Pela cratera.'],
      ['Por que a rocha derretida sobe?', 'Porque é mais leve que as rochas em volta.'],
      ['O que sai do vulcão além da rocha derretida?', 'Cinzas e gases.'],
      ['Onde costumam ficar os vulcões?', 'Nas bordas das placas tectônicas.'],
      ['Como se chama a rocha derretida depois que sai do vulcão?', 'Lava.'],
    ]),
  },
]

const preparedOnly = process.argv.includes('--prepared')
const exams = [...(preparedOnly ? [] : PLANTED), ...PREPARED.map((p) => ({ name: p.topic, hints: [] as number[], questions: p.questions }))]

let matched = 0
for (const { name, hints, questions } of exams) {
  const found = (await findHints(questions)).map((r) => r.question.id)
  const same = found.join() === hints.join()
  if (same) matched++
  console.log(`${same ? 'ok    ' : 'DIFFER'} ${name}: planted [${hints}], found [${found}]`)
}
console.log(`\n${matched} of ${exams.length} exams flagged exactly the planted questions.`)
