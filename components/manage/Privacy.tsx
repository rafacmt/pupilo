'use client'

import { useText } from '../../lib/i18n'
import { Section } from '../shell/Section'
import { EraseAll } from './EraseAll'
import styles from './Privacy.module.css'
import { Transfer } from './Transfer'

const TEXT = {
  pt: {
    title: 'Privacidade',
    intro: [
      'O pupilo é uma inteligência artificial. Ele usa um modelo de linguagem para anotar o que você ensina e para responder com base só nisso.',
      'Para estudar sozinho, você não precisa de conta e não informa nome, e-mail nem senha.',
    ],
    stays: 'O que fica no seu navegador',
    staysText: [
      'Fora do Pupilo Escola, seus pupilos, cadernos, conversas, provas, dias de ensino e conquistas ficam só no armazenamento local deste navegador. Eles não aparecem em outro aparelho nem em outro navegador. O Pupilo não usa cookies.',
      'As suas escolhas (a voz do pupilo, o tema, o movimento, o tamanho do texto, as áreas que você quer estudar, se prefere ensinar falando ou escrevendo, o modo desenho e se o cartão de ajustes da aula já apareceu) e a resposta a “Quanto você já sabe?” também ficam só aqui. Nenhuma delas vai para o servidor.',
      'O nome que você escreve no diploma de um pupilo fica só na página aberta: não é guardado nem enviado, e imprimir ou salvar a imagem não faz nenhum pedido.',
      'Um desenho que você anexa a uma mensagem fica guardado na conversa, neste navegador.',
    ],
    leaves: 'O que sai do seu navegador',
    leavesText: [
      'O idioma escolhido, português ou inglês, vai para o servidor quando você ensina, faz uma prova ou busca fontes. Ele define a língua das respostas.',
      'Cada mensagem que você envia vai para o servidor do Pupilo junto com o assunto, o caderno do pupilo, a última fala dele, o palpite que ele espera você confirmar e as dúvidas da última prova. A conversa inteira não vai. De lá, esse texto vai para um modelo de linguagem da Anthropic, que gera a resposta; a Anthropic guarda o que recebe segundo as regras dela.',
      'Reescrever o contexto no caderno envia o texto novo, com o assunto, ao servidor e de lá ao modelo da Anthropic, que anota os fatos dele.',
      'Se a mensagem leva um desenho, a imagem vai junto, e o modelo da Anthropic a recebe uma vez, para dizer que parte do desenho o seu texto não explica. Ele devolve só a posição dessa parte, nenhuma palavra; o pupilo mostra o recorte e pergunta o que é. O servidor do Pupilo não grava a imagem.',
      'O servidor do Pupilo não grava as suas mensagens nem os cadernos. Para limitar abusos, ele mantém na memória o endereço IP e a hora dos últimos pedidos; isso não vai para o disco e some quando o servidor reinicia. Quando algo dá errado, ele registra só qual rota falhou e o tipo do erro, nunca o texto. A empresa que hospeda o site pode registrar o endereço, o horário e a rota de cada pedido, como em qualquer site.',
      'No Pupilo Escola, professores e coordenação usam contas com e-mail; alunos entram com código e primeiro nome, sem e-mail nem senha. O Supabase, com o banco de dados nos Estados Unidos, guarda a turma, o primeiro nome do aluno, as tarefas, o texto dos fatos ensinados, como foram ensinados (digitados, ditados ou colados), a contagem de dúvidas e os resultados por questão. O professor da turma vê nomes, contagens, resultados e dificuldades da turma, não o texto do caderno nem o gabarito. A coordenação vê dados da turma, como totais, questões das tarefas e dificuldades agregadas, sem lista de alunos nem resultados individuais.',
      'Quando você busca fontes, só o termo que você digitou e o assunto do pupilo vão para o Firecrawl, um serviço de busca. O caderno e a conversa não vão.',
      'Na página Turma, quando você pede para ler um material ou criar uma prova, o Pupilo envia o link completo ao Firecrawl, inclusive os parâmetros depois de “?”. O Firecrawl pode usar uma cópia que guardou há até dois dias. Não cole links com dados de alunos ou códigos de acesso. O texto lido vai para o modelo da Anthropic, que sugere o assunto ou escreve as perguntas. O servidor do Pupilo não grava o material.',
      'Cada fonte achada aparece com a imagem da própria página. Para mostrá-la, o seu navegador pede a imagem direto ao site dela, como a Wikipédia ou a Britannica, sem dizer de que página veio o pedido; esse site vê o seu endereço IP, como em qualquer imagem da web.',
    ],
    speech: 'Quando você fala',
    speechText: [
      'O botão do microfone usa o reconhecimento de fala do próprio navegador. É o navegador que decide onde o áudio vira texto: no Chrome, por padrão, o áudio vai para um serviço do Google, a empresa do navegador, e volta como texto. O Pupilo não recebe nem grava o áudio, só o texto que aparece no campo, que você pode corrigir antes de enviar e que segue o mesmo caminho de uma mensagem digitada.',
      'Se esse serviço não responde, o microfone passa a usar o reconhecimento de fala do próprio aparelho, quando o navegador tem um. O navegador pode pedir para baixá-lo uma vez; com ele, o áudio não sai do aparelho.',
      'A voz do pupilo usa só vozes instaladas no seu aparelho. Se o navegador não tem uma voz em português do Brasil no aparelho, o pupilo não fala. O botão de silenciar guarda a sua escolha neste navegador.',
    ],
    families: 'Para famílias e escolas',
    familiesText: [
      'O Pupilo pode ser usado por estudantes menores de idade. Este trecho é para quem cuida deles.',
      'Para estudar sozinho, você não informa nome, e-mail nem senha. Para entrar numa turma, basta o código e o primeiro nome. O Pupilo não pergunta a idade do aluno.',
      'O que o estudante escreve ou dita vai para o servidor do Pupilo e, de lá, para um modelo de linguagem da Anthropic, que gera a resposta. O servidor do Pupilo não grava esse texto. A Anthropic guarda o que recebe segundo as regras dela.',
      'Quando o estudante usa o microfone, é o navegador que transforma a fala em texto. No Chrome, por padrão, o áudio vai para um serviço do Google. O Pupilo recebe só o texto.',
      'Num computador compartilhado, quem abrir o mesmo navegador depois vê os pupilos que ficaram ali. Fora do Pupilo Escola, os cadernos e as provas ficam só neste navegador. No Pupilo Escola, o texto dos fatos ensinados, como foram ensinados, a contagem de dúvidas e os resultados por questão também são guardados no Supabase.',
      'O pupilo é uma inteligência artificial e não corrige o que o estudante ensina. Um fato errado fica no caderno até alguém ler. Vale ler o caderno junto com o estudante.',
      'O Pupilo não tem sequência de dias, ranking, pontos por tempo de uso nem notificações.',
      'Peça ao estudante que não escreva dados pessoais, dele ou de outras pessoas.',
      'Esta página descreve o que o Pupilo faz. Ela não é orientação jurídica e não afirma que o Pupilo cumpre alguma lei. O Pupilo não pede autorização de responsável.',
    ],
    move: 'Levar um pupilo para outro navegador',
    moveText:
      '“Exportar” baixa um arquivo com um pupilo: o caderno, a conversa e as provas que ele fez. O arquivo não passa pelo servidor do Pupilo e não leva as provas lacradas, então a próxima prova do pupilo importado é escrita de novo. Quem abrir o arquivo lê o caderno e a conversa: envie só para quem você quer que leia. “Importar um pupilo” lê um arquivo desses e guarda o pupilo neste navegador, ao lado dos que já estão aqui.',
    erase: 'Como apagar',
    eraseText:
      '“Apagar”, no menu “…” de cada pupilo, remove esse pupilo deste navegador. Se você estiver com uma sessão do Pupilo Escola neste site, “Apagar tudo” pede ao Supabase que apague seus dados da turma antes de limpar o navegador. Se o pedido falhar, nada é apagado no navegador. São apagados seus vínculos como aluno (com os pupilos e resultados dessas turmas), seus vínculos como professor ou coordenador, as turmas de demonstração avulsas que você criou e as escolas de demonstração que você coordena. Turmas reais e a conta de acesso do Supabase continuam. Para pedir ajuda com a exclusão, escreva para tech@usepupilo.com. Limpar os dados nas configurações do navegador não apaga dados do Supabase.',
    ask: 'Um pedido',
    askText: 'Não escreva dados pessoais nas conversas, nem os seus nem os de outras pessoas. Tudo o que você escreve é enviado ao modelo de linguagem.',
  },
  en: {
    title: 'Privacy',
    intro: [
      'The pupil is an artificial intelligence. It uses a language model to write down what you teach and to answer based only on that.',
      'For solo study, you do not need an account or give a name, email address or password.',
    ],
    stays: 'What stays in your browser',
    staysText: [
      "Outside Pupilo Escola, your pupils, notebooks, conversations, exams, teaching days and achievements are kept only in this browser's local storage. They don't show up on another device or in another browser. Pupilo uses no cookies.",
      'Your choices (the pupil’s voice, the theme, motion, text size, the areas you want to study, whether you prefer to teach by speaking or writing, drawing mode and whether the lesson’s settings card has already appeared) and your answer to “How much do you already know?” also stay only here. None of them goes to the server.',
      "The name you write on a pupil's diploma stays only on the open page: it is not kept or sent, and printing or saving the image makes no request.",
      'A drawing you attach to a message is kept in the conversation, in this browser.',
    ],
    leaves: 'What leaves your browser',
    leavesText: [
      'Your chosen language, Portuguese or English, goes to the server when you teach, take an exam or search for sources. It sets the language of the responses.',
      "Each message you send goes to Pupilo's server together with the topic, the pupil's notebook, its last line, the guess it is waiting for you to confirm and the questions from the last exam. The whole conversation does not go. From there, that text goes to a language model from Anthropic, which writes the reply; Anthropic keeps what it receives under its own rules.",
      "Rewriting the context in the notebook sends the new text, with the topic, to the server and from there to Anthropic's model, which writes down its facts.",
      "If the message carries a drawing, the image goes with it, and Anthropic's model receives it once, to say which part of the drawing your text doesn't explain. It returns only the position of that part, no words; the pupil shows the crop and asks what it is. Pupilo's server does not store the image.",
      "Pupilo's server does not store your messages or the notebooks. To limit abuse, it keeps the IP address and the time of the latest requests in memory; this does not go to disk and is gone when the server restarts. When something goes wrong, it logs only which route failed and the type of error, never the text. The company that hosts the site may log the address, the time and the route of each request, as on any site.",
      "In Pupilo Escola, teachers and coordinators use e-mail accounts; students join with a class code and first name, without an e-mail address or password. Supabase, with the database hosted in the United States, stores the class, the student's first name, assignments, the text of taught facts and how they were taught (typed, spoken or pasted), the open doubt count and each question’s exam verdict. The class teacher sees names, counts, results and class learning gaps, not the notebook text or answer key. Coordinators see class-level data, including totals, assignment questions and aggregate learning gaps, not student lists or individual results.",
      "When you search for sources, only the term you typed and the pupil's topic go to Firecrawl, a search service. The notebook and the conversation do not.",
      "When you ask to read material or create an exam on the Class page, Pupilo sends the full link to Firecrawl, including any query parameters. Firecrawl may use a cached copy up to two days old. Don't paste links with student data or access tokens. The text goes to Anthropic's model to suggest a topic or write the questions. Pupilo's server does not store the material.",
      "Each source found shows the page's own image. To show it, your browser asks that page's site for the image directly, such as Wikipedia or Britannica, without saying which page the request came from; that site sees your IP address, as with any image on the web.",
    ],
    speech: 'When you speak',
    speechText: [
      "The microphone button uses the browser's own speech recognition. The browser decides where the audio turns into text: in Chrome, by default, the audio goes to a Google service, the company behind the browser, and comes back as text. Pupilo does not receive or store the audio, only the text that appears in the field, which you can fix before sending and which takes the same path as a typed message.",
      "If that service doesn't answer, the microphone switches to the device's own speech recognition, when the browser has one. The browser may ask to download it once; with it, the audio does not leave the device.",
      "The pupil's voice uses only voices installed on your device. If the browser has no English voice on the device, the pupil doesn't speak. The mute button keeps your choice in this browser.",
    ],
    families: 'For families and schools',
    familiesText: [
      'Pupilo may be used by students who are minors. This part is for the people who look after them.',
      'For solo study, you give no name, email address or password. To join a class, you give its code and your first name. Pupilo does not ask for the student’s age.',
      "What the student writes or dictates goes to Pupilo's server and, from there, to a language model from Anthropic, which writes the reply. Pupilo's server does not store that text. Anthropic keeps what it receives under its own rules.",
      'When the student uses the microphone, the browser turns the speech into text. In Chrome, by default, the audio goes to a Google service. Pupilo receives only the text.',
      'On a shared computer, whoever opens the same browser later sees the pupils left there. Outside Pupilo Escola, notebooks and exams stay only in this browser. In Pupilo Escola, the text of taught facts, how they were taught, the open doubt count and each question’s exam verdict are also stored in Supabase.',
      "The pupil is an artificial intelligence and does not correct what the student teaches. A wrong fact stays in the notebook until someone reads it. It's worth reading the notebook together with the student.",
      'Pupilo has no streaks, rankings, points for time spent or notifications.',
      'Ask the student not to write personal data, their own or anyone else’s.',
      'This page describes what Pupilo does. It is not legal advice and does not claim that Pupilo complies with any law. Pupilo does not ask for a guardian’s consent.',
    ],
    move: 'Taking a pupil to another browser',
    moveText:
      "“Export” downloads a file with one pupil: the notebook, the conversation and the exams it took. The file does not pass through Pupilo's server and does not carry the sealed exams, so the next exam of the imported pupil is written anew. Whoever opens the file can read the notebook and the conversation: send it only to people you want to read it. “Import a pupil” reads one of these files and keeps the pupil in this browser, next to the ones already here.",
    erase: 'How to erase',
    eraseText:
      '“Delete”, in each pupil’s “…” menu, removes that pupil from this browser. If you have a Pupilo Escola session on this site, “Erase everything” asks Supabase to remove your class data before clearing the browser. If the request fails, nothing is erased from the browser. This removes your student memberships (with their class pupils and results), your staff memberships, any standalone demo classes you created and any demo schools you coordinate. Real classes and the Supabase sign-in account remain. For help with erasure, write to tech@usepupilo.com. Clearing site data in the browser settings does not erase data in Supabase.',
    ask: 'One request',
    askText: "Don't write personal data in the conversations, neither yours nor anyone else's. Everything you write is sent to the language model.",
  },
}

/** "Privacidade" in Ajustes, linked from "Seus dados" and the menu. Every statement here was checked against the code: storage and erasing everything in lib/storage.ts, preferences in lib/preferences.ts, the room's turn request in components/room/Room.tsx, the diploma in components/diploma/DiplomaPage.tsx, export and import in lib/transfer.ts, speech in components/room/useVoice.ts (recognition where the browser runs it, per MDN's SpeechRecognition notes; local voices only), what each route receives in app/api, and the logs in app/api/input.ts. The English text says the same, sentence for sentence. */
export function Privacy() {
  const t = useText(TEXT)
  const paragraphs = (list: string[]) => list.map((p) => <p key={p}>{p}</p>)
  return (
    <Section title={t.title}>
      <div className={styles.prose}>
        <section>{paragraphs(t.intro)}</section>
        <section>
          <h3>{t.stays}</h3>
          {paragraphs(t.staysText)}
        </section>
        <section>
          <h3>{t.leaves}</h3>
          {paragraphs(t.leavesText)}
        </section>
        <section>
          <h3>{t.speech}</h3>
          {paragraphs(t.speechText)}
        </section>
        <section>
          <h3>{t.families}</h3>
          {paragraphs(t.familiesText)}
        </section>
        <section>
          <h3>{t.move}</h3>
          <p>{t.moveText}</p>
          <Transfer />
        </section>
        <section>
          <h3>{t.erase}</h3>
          <p>{t.eraseText}</p>
          <EraseAll />
        </section>
        <section>
          <h3>{t.ask}</h3>
          <p>{t.askText}</p>
        </section>
      </div>
    </Section>
  )
}
