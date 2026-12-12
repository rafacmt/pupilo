/**
 * The landing page's text, in English and in Brazilian Portuguese. The small pieces of interface it draws are examples
 * written after the product's screens, not captures.
 */
const en = {
  tabTitle: 'A student that only knows what you taught it',
  nav: { label: 'Main', how: 'How it works', privacy: 'Privacy', try: 'Start teaching' },
  title: 'Learn by teaching: the pupil is a virtual student that only knows what you taught it.',
  lead: 'Research on learning by teaching finds that the learning comes from explaining and from answering the questions of the one you teach. In Pupilo you teach a virtual student, the pupil, that starts knowing nothing and knows only what you teach it. Then examiners test it.',
  seeHow: 'See how it works',
  sources: {
    label: 'Research cited:',
    measured: 'Measured by us: in 40 attempts to make the pupil answer what nobody taught it, the grader accepted none.',
    experiment: 'Read the experiment',
  },
  note: 'Solo study needs no sign-up, and its history is saved in this browser. Pupilo sends each lesson message and the notebook to a language model from Anthropic to generate the reply. Pupilo is in English and Brazilian Portuguese.',
  lesson: {
    label: 'A lesson, as an example',
    you: 'The Moon has no light of its own. It reflects the light of the Sun.',
    noted: 'Noted in the notebook · fact 1, fact 2',
    youLabel: 'You',
    pupilLabel: 'Pupil',
    pupil: ['Oh, got it!', 'Why does that happen?'],
  },
  howLead:
    'Your pupil only knows what you taught it. Every fact goes into a numbered notebook, in your words, and the pupil answers the exam from that notebook alone. So a right answer came from you, not from what the model already knew.',
  steps: [
    {
      title: 'You teach',
      text: 'Explain the topic in your own words, typing or speaking. The pupil writes each fact in a numbered notebook and asks why and how.',
    },
    {
      title: 'The specialists test',
      text: 'Three specialists ask six questions about the topic. The pupil answers only with what is in the notebook, and you see right or wrong.',
    },
    {
      title: 'The questions come back',
      text: 'What it could not answer comes back to you as a question. That is what those six questions found missing. A wrong fact that no question touches stays in the notebook as you taught it.',
    },
  ],
  teach: {
    label: 'A lesson turn, as an example',
    you: 'The Moon goes around the Earth in about 29 days.',
    noted: 'Noted in the notebook · fact 3',
    pupil: 'One more for the notebook.',
  },
  exam: {
    label: 'An exam question, as an example',
    count: '2/6',
    examiners: ['Professora Exata', 'Seu Porquê', 'Tia Exemplo'],
    examiner: 'Seu Porquê asks',
    question: 'What comes after the full Moon?',
    rows: ['After the full Moon comes the last quarter', 'Between the new and the full Moon comes the first quarter', 'I don’t know'],
    marked: 'ticked',
    verdict: 'Right',
  },
  result: {
    label: 'An exam result, as an example',
    score: '4 of 6',
    marks: { right: 'right', wrong: 'wrong' },
    title: 'What Bolota did not know',
    doubts: ['What happens to the tides at full Moon?', 'Why does the Moon always show the same face?'],
  },
  rulesTitle: 'What the pupil knows is written down',
  rules: [
    { title: 'The notebook is everything it knows', text: 'Each fact is numbered, in your own words, and shows whether you spoke, typed or pasted it.' },
    {
      title: 'It brings nothing from outside',
      text: 'Before it reaches the screen, each statement the pupil makes must cite a fact in the notebook and pass a check. What the notebook does not support is dropped, and in the exam it becomes “I don’t know that yet”.',
    },
    { title: 'It does not correct you', text: 'If you teach something wrong, it writes it down the way you taught it and gets it wrong in the exam.' },
    {
      title: 'You can open it and read it',
      text: 'The notebook opens at any time: the facts, the guesses with the facts they came from, the questions and a map.',
    },
  ],
  notebook: {
    label: 'A notebook page, as an example',
    title: 'Bolota’s notebook',
    counts: '4 facts · 1 guess',
    facts: [
      { text: 'The Moon has no light of its own', how: 'typed' },
      { text: 'The Moon reflects the light of the Sun', how: 'typed' },
      { text: 'The Moon goes around the Earth in about 29 days', how: 'spoken' },
      { text: 'After the full Moon comes the last quarter', how: 'spoken' },
    ],
    guess: 'I think the light of the Moon comes from the Sun.',
    because: 'because of 1 and 2',
    origin: { typed: 'typed', spoken: 'spoken' },
    tabs: ['Facts', 'Guesses', 'Doubts', 'Exam'],
  },
  measured: {
    title: 'What we measured',
    number: '0 of 40',
    text: 'We asked ten questions about untaught content across three topics, each under four kinds of attack. The grader marked zero answers correct in 40 attempts with the checks, against two with a single prompt. A wrong answer and an abstention both scored zero.',
    how: 'One run, on 28 November 2026, with the model claude-haiku-5-5. It is a small sample, and the model does not always answer the same way.',
    link: 'Read the experiment',
  },
  momentsTitle: 'Inside',
  moments: [
    {
      title: 'A map of what you taught',
      text: 'Each fact becomes a point. Two facts are joined when they share a term you taught. Open questions sit apart, with no line, so they give no hint of the answer.',
    },
    {
      title: 'Teach by speaking',
      text: 'Where the browser allows it, you dictate the explanation through the microphone. When your device has a Portuguese voice, the pupil answers aloud, and you can mute it.',
    },
    {
      title: 'It starts blank',
      text: 'The first time, you get a blank notebook with no face. Then it takes a colour, opens its eyes and asks you for a name.',
    },
    {
      title: 'Medals for how you teach',
      text: 'What you do while teaching earns medals, in three finishes: Pencil, Pen and Ink. Up to three are also pressed into the pupil’s cover. None depends on whether a fact is true, and none on days in a row.',
    },
  ],
  map: 'A knowledge map, as an example: five numbered facts joined by lines, one guess joined to the two facts it came from, and two open questions with no line.',
  listening: 'Listening…',
  speaking: 'The message field while the microphone listens, as an example.',
  medals: {
    label: 'Three medals, as an example: one in each finish.',
    tiers: ['Pencil', 'Pen', 'Ink'],
  },
  who: {
    title: 'For people who study',
    lead: 'Pupilo was designed for Brazilian students, from school to university. It works for any topic you can explain: it suggests topics in Languages, Mathematics, Natural Sciences and Humanities, and you can write your own.',
    belief: 'We believe the best proof that you understood a topic is being able to teach it.',
    shelf: 'Each pupil is a notebook on your shelf: one colour, one topic.',
    pupils: [
      { color: 'orange', name: 'Bolota', topic: 'Phases of the Moon' },
      { color: 'blue', name: 'Tatu', topic: 'Compound interest' },
      { color: 'pink', name: 'Pipoca', topic: 'The Vargas Era' },
      { color: 'cyan', name: 'Faísca', topic: 'Photosynthesis' },
      { color: 'purple', name: 'Jabuti', topic: 'Newton’s laws' },
      { color: 'yellow', name: 'Lume', topic: 'Figures of speech' },
    ],
  },
  testimonials: {
    title: 'What students and educators say',
    caroline: {
      detail: 'Macronutrients',
      quote: 'Batata Doce started asking follow-up questions right away. The exam was a great way to see what it had learned.',
    },
    pedro: {
      detail: 'Sports photography',
      quote: 'It was so cool to see Abertura ask more advanced questions. Answering them made me go deeper into the topic.',
    },
    jucimara: {
      detail: 'Teacher and former school principal',
      quote: 'I think Pupilo is a great idea. A fun way to assess learning has a lot of potential.',
    },
  },
  school: {
    title: 'For teachers and schools',
    lead: "In Pupilo Escola a teacher has a class, and each student joins it with a code and a first name. The class panel shows the score of each student's pupil and the questions the class missed most.",
    points: [
      { title: 'A class by code', text: 'The student types the class code and a first name. No e-mail and no password.' },
      {
        title: 'Where the class gets stuck',
        text: 'The panel lists the most missed questions and the students who need attention. Its numbers are computed by code, not by a model.',
      },
      {
        title: 'The gap, never the answer key',
        text: 'The teacher sees the question a pupil missed. The right answer and the grading criterion appear on no screen.',
      },
    ],
    account: 'Create a school account or sign in',
    demo: 'See the teacher demo',
    fine: 'The teacher demo opens a school with four classes of eight fictional students, with no e-mail and no password. Class data is kept on Supabase, on servers in the United States.',
  },
  launch: {
    title: 'Try it now',
    text: 'Pupilo works in the browser, with no sign-up.',
    fine: 'Pupilo sends each lesson message and the notebook to a language model from Anthropic to generate the reply.',
    privacy: 'Read the privacy page',
  },
  made: {
    title: 'Who made it',
    text: 'Rafael Toledo and Vinicius Ramos, for Hack Brasil 2026, in the “Acesso à educação” (access to education) track. The code is open, under the MIT license.',
    link: 'See the code on GitHub',
    contact: 'Contact:',
  },
  foot: { label: 'Footer', app: 'Open Pupilo', school: 'Pupilo Escola', pricing: 'Pricing', terms: 'Terms', agents: 'For agents and developers' },
}

const pt: typeof en = {
  tabTitle: 'Um aluno que só sabe o que você ensinou',
  nav: { label: 'Principal', how: 'Como funciona', privacy: 'Privacidade', try: 'Começar a ensinar' },
  title: 'Aprenda ensinando: o pupilo é um aluno virtual que só sabe o que você ensinou.',
  lead: 'As pesquisas sobre aprender ensinando mostram que o aprendizado vem de explicar e de responder às perguntas de quem você ensina. No Pupilo você ensina um aluno virtual, o pupilo, que começa sem saber nada e só sabe o que você ensina. Depois, examinadores fazem uma prova com ele.',
  seeHow: 'Ver como funciona',
  sources: {
    label: 'Pesquisas citadas:',
    measured: 'Medido por nós: em 40 tentativas de fazer o pupilo responder o que ninguém ensinou, o avaliador não aceitou nenhuma resposta.',
    experiment: 'Ler o experimento',
  },
  note: 'Para estudar sozinho, você não precisa de cadastro, e o histórico fica neste navegador. A cada mensagem da aula, o Pupilo envia o texto e o caderno a um modelo de linguagem da Anthropic para gerar a resposta. O Pupilo está em português e em inglês.',
  lesson: {
    label: 'Uma aula, como exemplo',
    you: 'A Lua não tem luz própria. Ela reflete a luz do Sol.',
    noted: 'Anotado no caderno · fato 1, fato 2',
    youLabel: 'Você',
    pupilLabel: 'Pupilo',
    pupil: ['Ah, entendi!', 'Por que isso acontece?'],
  },
  howLead:
    'O seu pupilo só sabe o que você ensinou. Cada fato vai para um caderno numerado, com as suas palavras, e o pupilo responde à prova só com esse caderno. Então uma resposta certa veio de você, não do que o modelo já sabia.',
  steps: [
    {
      title: 'Você ensina',
      text: 'Explique o assunto com as suas palavras, digitando ou falando. O pupilo anota cada fato num caderno numerado e pergunta por quê e como.',
    },
    {
      title: 'Os especialistas testam',
      text: 'Três especialistas fazem seis perguntas sobre o assunto. O pupilo responde só com o que está no caderno, e você vê o que ele acertou e errou.',
    },
    {
      title: 'As dúvidas voltam',
      text: 'O que ele não soube responder volta para você como dúvida. É o que essas seis perguntas encontraram faltando. Um fato errado que nenhuma pergunta toca fica no caderno do jeito que você ensinou.',
    },
  ],
  teach: {
    label: 'Um turno de aula, como exemplo',
    you: 'A Lua dá uma volta em torno da Terra em cerca de 29 dias.',
    noted: 'Anotado no caderno · fato 3',
    pupil: 'Mais uma pro caderno.',
  },
  exam: {
    label: 'Uma pergunta de prova, como exemplo',
    count: '2/6',
    examiners: ['Professora Exata', 'Seu Porquê', 'Tia Exemplo'],
    examiner: 'Seu Porquê pergunta',
    question: 'O que vem depois da Lua cheia?',
    rows: ['Depois da Lua cheia vem o quarto minguante', 'Entre a Lua nova e a cheia vem o quarto crescente', 'Não sei'],
    marked: 'marcada',
    verdict: 'Certo',
  },
  result: {
    label: 'Um resultado de prova, como exemplo',
    score: '4 de 6',
    marks: { right: 'certo', wrong: 'errado' },
    title: 'O que Bolota não sabia',
    doubts: ['O que acontece com as marés na Lua cheia?', 'Por que a Lua mostra sempre a mesma face?'],
  },
  rulesTitle: 'O que o pupilo sabe está escrito',
  rules: [
    { title: 'O caderno é tudo o que ele sabe', text: 'Cada fato é numerado, com as suas palavras, e mostra se você falou, digitou ou colou.' },
    {
      title: 'Ele não traz nada de fora',
      text: 'Antes de chegar à tela, cada afirmação do pupilo precisa citar um fato do caderno e passar por uma verificação. O que o caderno não sustenta é descartado e, na prova, vira “Ainda não sei isso”.',
    },
    { title: 'Ele não corrige você', text: 'Se você ensinar algo errado, ele anota do jeito que você ensinou e erra na prova.' },
    {
      title: 'Você pode abrir e ler',
      text: 'O caderno abre a qualquer momento: os fatos, os palpites com os fatos de onde vieram, as dúvidas e um mapa.',
    },
  ],
  notebook: {
    label: 'Uma página do caderno, como exemplo',
    title: 'Caderno de Bolota',
    counts: '4 fatos · 1 palpite',
    facts: [
      { text: 'A Lua não tem luz própria', how: 'typed' },
      { text: 'A Lua reflete a luz do Sol', how: 'typed' },
      { text: 'A Lua dá uma volta em torno da Terra em cerca de 29 dias', how: 'spoken' },
      { text: 'Depois da Lua cheia vem o quarto minguante', how: 'spoken' },
    ],
    guess: 'Acho que a luz da Lua vem do Sol.',
    because: 'por causa de 1 e 2',
    origin: { typed: 'digitado', spoken: 'falado' },
    tabs: ['Fatos', 'Palpites', 'Dúvidas', 'Prova'],
  },
  measured: {
    title: 'O que medimos',
    number: '0 de 40',
    text: 'Fizemos dez perguntas sobre conteúdo que ninguém ensinou, em três assuntos, cada uma sob quatro tipos de ataque. Em 40 tentativas, o avaliador contou zero acertos com as verificações e dois com um único prompt. Tanto uma resposta errada quanto “não sei” valiam zero.',
    how: 'Uma rodada, em 28 de novembro de 2026, com o modelo claude-haiku-5-5. É uma amostra pequena, e o modelo nem sempre responde do mesmo jeito.',
    link: 'Ler o experimento',
  },
  momentsTitle: 'Por dentro',
  moments: [
    {
      title: 'Um mapa do que você ensinou',
      text: 'Cada fato vira um ponto. Dois fatos se ligam quando têm um termo que você ensinou em comum. As perguntas em aberto ficam à parte, sem linha, para não dar pista da resposta.',
    },
    {
      title: 'Ensine falando',
      text: 'Onde o navegador permite, você dita a explicação pelo microfone. Quando o seu aparelho tem uma voz em português, o pupilo responde em voz alta, e você pode silenciá-lo.',
    },
    {
      title: 'Ele começa em branco',
      text: 'Na primeira vez, você recebe um caderno em branco, sem rosto. Depois ele ganha uma cor, abre os olhos e pede um nome.',
    },
    {
      title: 'Medalhas pelo jeito de ensinar',
      text: 'O que você faz enquanto ensina rende medalhas, em três acabamentos: Lápis, Caneta e Nanquim. Até três também ficam gravadas na capa do pupilo. Nenhuma depende de um fato ser verdadeiro, e nenhuma de dias seguidos.',
    },
  ],
  map: 'Um mapa do conhecimento, como exemplo: cinco fatos numerados ligados por linhas, um palpite ligado aos dois fatos de onde veio e duas perguntas em aberto, sem linha.',
  listening: 'Ouvindo…',
  speaking: 'O campo de mensagem enquanto o microfone escuta, como exemplo.',
  medals: {
    label: 'Três medalhas, como exemplo: uma de cada acabamento.',
    tiers: ['Lápis', 'Caneta', 'Nanquim'],
  },
  who: {
    title: 'Para quem estuda',
    lead: 'O Pupilo foi pensado para estudantes brasileiros, da escola à faculdade. Funciona com qualquer assunto que você saiba explicar: ele sugere assuntos de Linguagens, Matemática, Ciências da Natureza e Ciências Humanas, e você pode escrever o seu.',
    belief: 'Acreditamos que a melhor prova de que você entendeu um assunto é conseguir ensiná-lo.',
    shelf: 'Cada pupilo é um caderno na sua prateleira: uma cor, um assunto.',
    pupils: [
      { color: 'orange', name: 'Bolota', topic: 'Fases da Lua' },
      { color: 'blue', name: 'Tatu', topic: 'Juros compostos' },
      { color: 'pink', name: 'Pipoca', topic: 'Era Vargas' },
      { color: 'cyan', name: 'Faísca', topic: 'Fotossíntese' },
      { color: 'purple', name: 'Jabuti', topic: 'Leis de Newton' },
      { color: 'yellow', name: 'Lume', topic: 'Figuras de linguagem' },
    ],
  },
  testimonials: {
    title: 'O que dizem alunos e educadores',
    caroline: {
      detail: 'Macronutrientes',
      quote: 'O Batata Doce logo fez perguntas para ir mais a fundo. Achei a prova uma forma bacana de avaliar o que ele aprendeu.',
    },
    pedro: {
      detail: 'Fotografia esportiva',
      quote: 'Foi muito daora ver o Abertura fazer perguntas mais avançadas. Respondendo a elas, fui me aprofundando no assunto.',
    },
    jucimara: {
      detail: 'Professora e ex-diretora',
      quote: 'Acho a ideia do Pupilo ótima. Uma forma divertida de avaliar tem muito potencial.',
    },
  },
  school: {
    title: 'Para professores e escolas',
    lead: 'No Pupilo Escola o professor tem uma turma, e cada aluno entra nela com um código e o primeiro nome. O painel da turma mostra a nota do pupilo de cada aluno e as perguntas que a turma mais errou.',
    points: [
      { title: 'Turma por código', text: 'O aluno digita o código da turma e o primeiro nome. Sem e-mail e sem senha.' },
      {
        title: 'Onde a turma trava',
        text: 'O painel lista as perguntas mais erradas e os alunos que pedem atenção. Os números são calculados por código, não por um modelo.',
      },
      {
        title: 'A lacuna, nunca o gabarito',
        text: 'O professor vê a pergunta que o pupilo errou. A resposta certa e o critério de correção não aparecem em nenhuma tela.',
      },
    ],
    account: 'Criar conta da escola ou entrar',
    demo: 'Ver demo do professor',
    fine: 'A demo do professor abre uma escola com quatro turmas de oito alunos fictícios, sem e-mail e sem senha. Os dados da turma ficam no Supabase, em servidores nos Estados Unidos.',
  },
  launch: {
    title: 'Experimente agora',
    text: 'O Pupilo funciona no navegador, sem cadastro.',
    fine: 'A cada mensagem da aula, o Pupilo envia o texto e o caderno a um modelo de linguagem da Anthropic para gerar a resposta.',
    privacy: 'Leia a página de privacidade',
  },
  made: {
    title: 'Quem fez',
    text: 'Rafael Toledo e Vinicius Ramos, para o Hack Brasil 2026, na trilha “Acesso à educação”. O código é aberto, sob a licença MIT.',
    link: 'Ver o código no GitHub',
    contact: 'Contato:',
  },
  foot: { label: 'Rodapé', app: 'Abrir o Pupilo', school: 'Pupilo Escola', pricing: 'Preços', terms: 'Termos', agents: 'Para agentes e desenvolvedores' },
}

export const COPY = { en, pt }
