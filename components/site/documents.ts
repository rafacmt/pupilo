/**
 * The text of the pricing, terms of use and privacy pages, in Brazilian Portuguese and in English. The terms and the
 * privacy policy are drafts that no lawyer has reviewed, and each page says so.
 */
export type Doc = {
  title: string
  updated: string
  notice: string
  intro: string[]
  plans?: { name: string; price: string; who: string; items: string[] }[]
  sections: { title: string; text: string[] }[]
}

const CONTACT = 'tech@usepupilo.com'

export const PRICING: { pt: Doc; en: Doc } = {
  pt: {
    title: 'Preços',
    updated: 'Atualizado em 12 de dezembro de 2026',
    notice:
      'Hoje o Pupilo é uma demonstração e nada é cobrado. Esta página mostra os planos e os preços previstos para o lançamento. Eles ainda não foram testados com escolas e podem mudar.',
    intro: [
      'O Pupilo tem dois planos. No Pupilo Casa, quem estuda ensina o seu pupilo sem conta e sem pagar. No Pupilo Escola, o professor acompanha a turma, e quem paga é a escola ou a rede de ensino, nunca o aluno.',
    ],
    plans: [
      {
        name: 'Pupilo Casa',
        price: 'Grátis',
        who: 'Para quem estuda em casa.',
        items: ['Aulas, provas, caderno e mapa do que foi ensinado', 'Ensinar digitando, falando ou desenhando', 'Sem conta: tudo fica guardado no navegador'],
      },
      {
        name: 'Pupilo Escola · Professor',
        price: 'Grátis',
        who: 'Para um professor começar com as suas turmas. Previsto: até 2 turmas.',
        items: ['Turma por código, sem e-mail do aluno', 'Prova da turma', 'O que a turma ainda não explicou, por aluno'],
      },
      {
        name: 'Pupilo Escola · Escola',
        price: 'Previsto: R$ 4 por aluno por mês',
        who: 'Para escolas particulares e cursos.',
        items: ['Turmas sem limite', 'Visão da escola por disciplina', 'Resumo da turma por e-mail para o professor'],
      },
      {
        name: 'Pupilo Escola · Rede pública',
        price: 'Previsto: R$ 30 por aluno por ano',
        who: 'Para secretarias de educação, em contrato anual.',
        items: ['Um piloto sem custo antes do contrato', 'Visão da rede por escola', 'Formação dos professores'],
      },
    ],
    sections: [
      {
        title: 'Por que o aluno não paga',
        text: [
          'O Pupilo foi pensado para estudantes da escola pública. Cobrar do aluno deixaria de fora quem mais precisa. Por isso o plano de quem estuda é grátis, e a receita prevista vem da escola e da rede, que recebem a visão da turma.',
        ],
      },
      {
        title: 'De onde vêm estes preços',
        text: [
          'Cada aula e cada prova usam um modelo de linguagem, e isso tem custo. A nossa estimativa é de cerca de R$ 0,23 por sessão de uma aula com uma prova. Ela foi calculada a partir do preço público do modelo e conferida numa sessão de teste, com uma aula de 20 turnos e uma prova de seis questões. Ainda não foi medida com uma turma de verdade.',
          'Os preços previstos ficam abaixo dos de plataformas de estudo com inteligência artificial vendidas a escolas e redes, que publicam valores por aluno por ano.',
        ],
      },
      {
        title: 'O que o preço nunca inclui',
        text: ['O Pupilo não mostra anúncios e não vende dados. Os dados de uma turma servem ao aluno e ao professor dele.'],
      },
      {
        title: 'Falar com a gente',
        text: [`Escolas, redes e professores que queiram um piloto podem escrever para ${CONTACT}.`],
      },
    ],
  },
  en: {
    title: 'Pricing',
    updated: 'Updated on 12 December 2026',
    notice:
      'Today Pupilo is a demo and nothing is charged. This page shows the plans and the prices planned for launch. They have not been tested with schools yet and may change.',
    intro: [
      'Pupilo has two plans. In Pupilo Casa (home), the person studying teaches their pupil with no account and no payment. In Pupilo Escola (school), the teacher follows the class, and the school or the school network pays, never the student.',
    ],
    plans: [
      {
        name: 'Pupilo Casa',
        price: 'Free',
        who: 'For studying at home.',
        items: [
          'Lessons, exams, the notebook and a map of what was taught',
          'Teach by typing, speaking or drawing',
          'No account: everything is kept in the browser',
        ],
      },
      {
        name: 'Pupilo Escola · Teacher',
        price: 'Free',
        who: 'For one teacher to start with their classes. Planned: up to 2 classes.',
        items: ['A class by code, with no student email', 'The class exam', 'What the class has not explained yet, by student'],
      },
      {
        name: 'Pupilo Escola · School',
        price: 'Planned: R$ 4 per student per month',
        who: 'For private schools and courses.',
        items: ['Unlimited classes', 'A view of the school by subject', 'A class summary by email for the teacher'],
      },
      {
        name: 'Pupilo Escola · Public network',
        price: 'Planned: R$ 30 per student per year',
        who: 'For education departments, on a yearly contract.',
        items: ['A pilot at no cost before the contract', 'A view of the network by school', 'Teacher training'],
      },
    ],
    sections: [
      {
        title: 'Why the student does not pay',
        text: [
          'Pupilo was designed for students in Brazilian public schools. Charging the student would leave out those who need it most. So the plan for the person studying is free, and the planned revenue comes from the school and the network, which get the view of the class.',
        ],
      },
      {
        title: 'Where these prices come from',
        text: [
          'Every lesson and every exam uses a language model, and that has a cost. Our estimate is about R$ 0.23 per session of one lesson with one exam. It was calculated from the public price of the model and checked on one test session, a lesson of 20 turns and an exam of six questions. It has not been measured with a real class yet.',
          'The planned prices are below those of study platforms with artificial intelligence sold to schools and networks, which publish prices per student per year.',
        ],
      },
      {
        title: 'What the price never includes',
        text: ['Pupilo shows no ads and sells no data. The data of a class serves the student and their teacher.'],
      },
      {
        title: 'Talk to us',
        text: [`Schools, networks and teachers who want a pilot can write to ${CONTACT}.`],
      },
    ],
  },
}

export const TERMS: { pt: Doc; en: Doc } = {
  pt: {
    title: 'Termos de uso',
    updated: 'Atualizado em 12 de dezembro de 2026',
    notice: 'Este texto é um rascunho. Ele descreve como o Pupilo funciona hoje, mas ainda não foi revisado por um advogado e vai mudar antes do lançamento.',
    intro: [
      'O Pupilo é um projeto de Rafael Toledo e Vinicius Ramos, feito para o Hack Brasil 2026. Ao usar o Pupilo, você concorda com o que está escrito aqui.',
    ],
    sections: [
      {
        title: '1. O que é o Pupilo',
        text: [
          'O Pupilo é um aplicativo de estudo. Você ensina um aluno virtual, o pupilo, que só sabe o que você ensinou. Depois, examinadores fazem uma prova com ele, e a nota mostra o que você explicou bem e o que faltou.',
          'Hoje o Pupilo é uma demonstração. Ele pode mudar, ficar fora do ar ou ser encerrado sem aviso.',
        ],
      },
      {
        title: '2. Quem pode usar',
        text: ['O Pupilo não tem conta e não pergunta a idade. Crianças e adolescentes devem usar o Pupilo com o conhecimento de um responsável ou da escola.'],
      },
      {
        title: '3. O pupilo é uma inteligência artificial',
        text: [
          'O pupilo usa um modelo de linguagem para anotar o que você ensina e para responder só com isso. Ele não corrige o que você ensina: um fato errado fica no caderno como foi ensinado.',
          'O Pupilo não é uma fonte de consulta nem substitui o professor. Ele não promete nota, aprovação nem resultado em prova.',
        ],
      },
      {
        title: '4. O que você escreve',
        text: [
          'O que você escreve, dita ou desenha é seu. Para o pupilo responder, esse conteúdo é enviado ao servidor do Pupilo e a um modelo de linguagem da Anthropic, como a página de privacidade explica.',
          'Não escreva dados pessoais, seus ou de outras pessoas.',
        ],
      },
      {
        title: '5. Uso aceito',
        text: [
          'Não use o Pupilo para conteúdo obsceno, para prejudicar outras pessoas nem para sobrecarregar o serviço. O Pupilo recusa assuntos obscenos e limita o número de pedidos por endereço.',
        ],
      },
      {
        title: '6. Preço',
        text: ['Hoje nada é cobrado. A página de preços mostra os planos previstos. Nenhuma cobrança começa sem um contrato ou um aceite à parte.'],
      },
      {
        title: '7. Sem garantia',
        text: [
          'O Pupilo é oferecido como está. Os seus pupilos ficam guardados no seu navegador: se você apagar os dados do navegador ou trocar de aparelho, eles se perdem, e não há cópia no servidor. Use “Exportar” para guardar um arquivo.',
        ],
      },
      {
        title: '8. Código aberto',
        text: ['O código do Pupilo é aberto, sob a licença MIT, em https://github.com/rafacmt/pupilo.'],
      },
      {
        title: '9. Mudanças e contato',
        text: [
          'Estes termos podem mudar, e a data no topo mostra a última mudança. Eles seguem a lei brasileira.',
          `Para falar com a gente, escreva para ${CONTACT}.`,
        ],
      },
    ],
  },
  en: {
    title: 'Terms of use',
    updated: 'Updated on 12 December 2026',
    notice: 'This text is a draft. It describes how Pupilo works today, but no lawyer has reviewed it yet and it will change before launch.',
    intro: ['Pupilo is a project by Rafael Toledo and Vinicius Ramos, made for Hack Brasil 2026. By using Pupilo, you agree with what is written here.'],
    sections: [
      {
        title: '1. What Pupilo is',
        text: [
          'Pupilo is a study app. You teach a virtual student, the pupil, that knows only what you taught it. Then examiners test it, and the score shows what you explained well and what was missing.',
          'Today Pupilo is a demo. It may change, go offline or be closed without notice.',
        ],
      },
      {
        title: '2. Who can use it',
        text: [
          'Pupilo has no account and does not ask your age. Children and teenagers should use Pupilo with the knowledge of a guardian or of their school.',
        ],
      },
      {
        title: '3. The pupil is an artificial intelligence',
        text: [
          'The pupil uses a language model to write down what you teach and to answer with that alone. It does not correct what you teach: a wrong fact stays in the notebook as it was taught.',
          'Pupilo is not a reference source and does not replace a teacher. It promises no grade, no approval and no exam result.',
        ],
      },
      {
        title: '4. What you write',
        text: [
          "What you write, dictate or draw is yours. For the pupil to answer, that content is sent to Pupilo's server and to a language model from Anthropic, as the privacy page explains.",
          "Do not write personal data, yours or other people's.",
        ],
      },
      {
        title: '5. Accepted use',
        text: [
          'Do not use Pupilo for obscene content, to harm other people or to overload the service. Pupilo refuses obscene topics and limits the number of requests per address.',
        ],
      },
      {
        title: '6. Price',
        text: ['Today nothing is charged. The pricing page shows the planned plans. No charge starts without a contract or a separate acceptance.'],
      },
      {
        title: '7. No warranty',
        text: [
          'Pupilo is offered as it is. Your pupils are kept in your browser: if you clear the browser data or change device, they are lost, and there is no copy on the server. Use “Export” to keep a file.',
        ],
      },
      {
        title: '8. Open source',
        text: ["Pupilo's code is open, under the MIT license, at https://github.com/rafacmt/pupilo."],
      },
      {
        title: '9. Changes and contact',
        text: ['These terms may change, and the date at the top shows the last change. They follow Brazilian law.', `To talk to us, write to ${CONTACT}.`],
      },
    ],
  },
}

export const PRIVACY: { pt: Doc; en: Doc } = {
  pt: {
    title: 'Política de privacidade',
    updated: 'Atualizada em 12 de dezembro de 2026',
    notice:
      'Este texto é um rascunho. Ele descreve o que o Pupilo faz com os dados hoje, mas ainda não foi revisado por um advogado. Ele não é orientação jurídica e não afirma que o Pupilo cumpre alguma lei.',
    intro: [
      'O Pupilo é um projeto de Rafael Toledo e Vinicius Ramos. Esta página resume o que acontece com os dados de quem usa o Pupilo. O detalhe de cada dado está em “Privacidade”, nos Ajustes do aplicativo, em /settings/privacy.',
    ],
    sections: [
      {
        title: '1. O que o Pupilo não pede',
        text: [
          'Quem estuda não tem conta. O Pupilo não pede nome, e-mail, senha, idade nem escola ao aluno. Só professores e coordenadores do Pupilo Escola criam uma conta, com nome, e-mail e senha. Ele não usa cookies de rastreamento, não mostra anúncios e não vende dados.',
        ],
      },
      {
        title: '2. O que fica no seu navegador',
        text: [
          'Os pupilos, os cadernos, as conversas, as provas e as suas preferências ficam guardados só no navegador do aparelho que você usa. O servidor do Pupilo não grava as mensagens nem os cadernos.',
        ],
      },
      {
        title: '3. O que sai do seu navegador',
        text: [
          'Cada mensagem que você envia vai para o servidor do Pupilo com o assunto e o caderno do pupilo, e de lá para um modelo de linguagem da Anthropic, que gera a resposta. A Anthropic guarda o que recebe segundo as regras dela.',
          'Quando você busca fontes, o termo digitado e o assunto do pupilo vão para o Firecrawl, um serviço de busca. Quando você usa o microfone, é o navegador que transforma a fala em texto, e o Pupilo recebe só o texto.',
          'Para limitar abusos, o servidor conta os pedidos de cada endereço IP por minuto, na memória e num banco de dados (Supabase), que guarda só um resumo SHA-256 do endereço. A empresa que hospeda o site pode registrar o endereço, o horário e a rota de cada pedido.',
        ],
      },
      {
        title: '4. Turmas do Pupilo Escola',
        text: [
          'Se você entra numa turma com um código, o primeiro nome que você digita e o que o seu pupilo fez nas tarefas dessa turma, como o texto dos fatos ensinados, se foram digitados, ditados ou colados, a contagem de dúvidas e o resultado de cada questão da prova, ficam guardados num banco de dados da Supabase, hospedado nos Estados Unidos. O professor vê nomes, contagens, resultados e dificuldades da turma, não o texto dos fatos nem o gabarito. A coordenação vê dados da turma, como totais, questões das tarefas e dificuldades agregadas, sem lista de alunos nem resultados individuais. A turma não pede e-mail nem senha do aluno. O navegador envia os resultados para gravação, e o banco só aceita resultados com o comprovante de correção emitido pelo servidor.',
          'Esses dados servem ao aluno e ao professor dele. Eles não são usados para anúncios nem vendidos.',
        ],
      },
      {
        title: '5. Crianças e adolescentes',
        text: [
          'O Pupilo pode ser usado por menores de idade. Por isso ele pede o mínimo: nenhum cadastro em casa e só o primeiro nome numa turma. Ele não tem sequência de dias, ranking nem notificações.',
          'Hoje o Pupilo não pede autorização de um responsável. Antes de uma escola ou rede usar o Pupilo Escola com os seus alunos, o contrato com ela precisa definir quem responde pelos dados e como os responsáveis são informados e consentem, como pede a Lei Geral de Proteção de Dados para dados de crianças.',
        ],
      },
      {
        title: '6. Os seus direitos',
        text: [
          'Você pode ver tudo o que o pupilo sabe no caderno dele. Para apagar os dados do navegador, use “Apagar” em cada pupilo ou “Apagar tudo”, nos Ajustes; quando há uma sessão do Pupilo Escola neste site, “Apagar tudo” também remove seus vínculos como aluno (com os pupilos e resultados dessas turmas) e como professor ou coordenador, suas turmas de demonstração avulsas e as escolas de demonstração que você coordena. Não apaga turmas reais nem a conta de acesso do Supabase. Para levar os dados, use “Exportar”.',
          `Para ver, corrigir ou apagar os dados de uma turma, fale com o professor da turma ou escreva para ${CONTACT}.`,
        ],
      },
      {
        title: '7. Mudanças',
        text: ['Esta política pode mudar, e a data no topo mostra a última mudança.'],
      },
    ],
  },
  en: {
    title: 'Privacy policy',
    updated: 'Updated on 12 December 2026',
    notice:
      'This text is a draft. It describes what Pupilo does with data today, but no lawyer has reviewed it yet. It is not legal guidance and does not claim that Pupilo complies with any law.',
    intro: [
      'Pupilo is a project by Rafael Toledo and Vinicius Ramos. This page sums up what happens to the data of those who use Pupilo. The detail of each piece of data is in “Privacy”, in the app’s Settings, at /settings/privacy.',
    ],
    sections: [
      {
        title: '1. What Pupilo does not ask for',
        text: [
          'Students have no account. Pupilo asks a student for no name, email, password, age or school. Only Pupilo Escola teachers and coordinators create an account, with a name, an email and a password. It uses no tracking cookies, shows no ads and sells no data.',
        ],
      },
      {
        title: '2. What stays in your browser',
        text: [
          "The pupils, the notebooks, the conversations, the exams and your preferences are kept only in the browser of the device you use. Pupilo's server does not store the messages or the notebooks.",
        ],
      },
      {
        title: '3. What leaves your browser',
        text: [
          "Each message you send goes to Pupilo's server with the topic and the pupil's notebook, and from there to a language model from Anthropic, which writes the reply. Anthropic keeps what it receives under its own rules.",
          "When you search for sources, the term you typed and the pupil's topic go to Firecrawl, a search service. When you use the microphone, the browser turns speech into text, and Pupilo receives only the text.",
          'To limit abuse, the server counts the requests of each IP address per minute, in memory and in a database (Supabase), which keeps only a SHA-256 digest of the address. The company that hosts the site may log the address, the time and the route of each request.',
        ],
      },
      {
        title: '4. Pupilo Escola classes',
        text: [
          'If you join a class with a code, the first name you type and what your pupil did in the assignments of that class, such as the text of taught facts, whether they were typed, spoken or pasted, the open doubt count and each exam question’s verdict, are kept in a Supabase database, hosted in the United States. The class teacher sees names, counts, results and class learning gaps, not the fact text or answer key. Coordinators see class-level data, including totals, assignment questions and aggregate learning gaps, not student lists or individual results. The class asks for no student email or password. The browser submits the results, and the database only accepts verdicts with a receipt issued by the grading server.',
          'This data serves the student and their teacher. It is not used for ads and is not sold.',
        ],
      },
      {
        title: '5. Children and teenagers',
        text: [
          'Pupilo can be used by minors. So it asks for the minimum: no sign-up at home and only a first name in a class. It has no day streak, no ranking and no notifications.',
          'Today Pupilo does not ask for a guardian’s authorization. Before a school or a network uses Pupilo Escola with its students, the contract with it has to define who answers for the data and how guardians are informed and consent, as Brazil’s General Data Protection Law (LGPD) requires for children’s data.',
        ],
      },
      {
        title: '6. Your rights',
        text: [
          'You can see everything the pupil knows in its notebook. To erase the data in the browser, use “Delete” on each pupil or “Erase everything”, in Settings; when there is a Pupilo Escola session on this site, “Erase everything” also removes your student memberships (with their class pupils and results), your staff memberships, your standalone demo classes and any demo schools you coordinate. It does not delete real classes or the Supabase sign-in account. To take the data with you, use “Export”.',
          `To see, correct or erase the data of a class, talk to the class’s teacher or write to ${CONTACT}.`,
        ],
      },
      {
        title: '7. Changes',
        text: ['This policy may change, and the date at the top shows the last change.'],
      },
    ],
  },
}
