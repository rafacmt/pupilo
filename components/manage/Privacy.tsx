import { Section } from '../shell/Section'
import { EraseAll } from './EraseAll'
import styles from './Privacy.module.css'
import { Transfer } from './Transfer'

/** "Privacidade" in Ajustes, linked from "Seus dados" and the menu. Every statement here was checked against the code: storage and erasing everything in lib/storage.ts, preferences in lib/preferences.ts, the room's turn request in components/room/Room.tsx, the diploma in components/diploma/DiplomaPage.tsx, export and import in lib/transfer.ts, speech in components/room/useVoice.ts (recognition where the browser runs it, per MDN's SpeechRecognition notes; local voices only), what each route receives in app/api, and the logs in app/api/input.ts. */
export function Privacy() {
  return (
    <Section title="Privacidade">
      <div className={styles.prose}>
        <section>
          <p>O pupilo é uma inteligência artificial. Ele usa um modelo de linguagem para anotar o que você ensina e para responder com base só nisso.</p>
          <p>O Pupilo não tem conta. Você não informa nome, e-mail nem senha.</p>
        </section>
        <section>
          <h3>O que fica no seu navegador</h3>
          <p>
            Os seus pupilos, os cadernos, as conversas, as provas, os dias em que você ensinou e as contagens das conquistas ficam guardados só neste navegador,
            neste aparelho, no armazenamento local do site. Eles não aparecem em outro aparelho nem em outro navegador. O Pupilo não usa cookies.
          </p>
          <p>
            As suas preferências (a voz do pupilo, o tema, o movimento, o tamanho do texto, as áreas que você quer estudar, se prefere ensinar falando ou
            escrevendo, o modo desenho e se o cartão de ajustes da aula já apareceu) e a resposta a “Quanto você já sabe?” também ficam só aqui. Nenhuma delas
            vai para o servidor.
          </p>
          <p>
            O nome que você escreve no diploma de um pupilo fica só na página aberta: não é guardado nem enviado, e imprimir ou salvar a imagem não faz nenhum
            pedido.
          </p>
          <p>Um desenho que você anexa a uma mensagem fica guardado na conversa, neste navegador.</p>
        </section>
        <section>
          <h3>O que sai do seu navegador</h3>
          <p>
            Cada mensagem que você envia vai para o servidor do Pupilo junto com o assunto, o caderno do pupilo, a última fala dele, o palpite que ele espera
            você confirmar e as dúvidas da última prova. A conversa inteira não vai. De lá, esse texto vai para um modelo de linguagem da Anthropic, que gera a
            resposta; a Anthropic guarda o que recebe segundo as regras dela.
          </p>
          <p>Reescrever o contexto no caderno envia o texto novo, com o assunto, ao servidor e de lá ao modelo da Anthropic, que anota os fatos dele.</p>
          <p>
            Se a mensagem leva um desenho, a imagem vai junto, e o modelo da Anthropic a recebe uma vez, para dizer que parte do desenho o seu texto não
            explica. Ele devolve só a posição dessa parte, nenhuma palavra; o pupilo mostra o recorte e pergunta o que é. O servidor do Pupilo não grava a
            imagem.
          </p>
          <p>
            O servidor do Pupilo não grava as suas mensagens nem os cadernos. Para limitar abusos, ele mantém na memória o endereço IP e a hora dos últimos
            pedidos; isso não vai para o disco e some quando o servidor reinicia. Quando algo dá errado, ele registra só qual rota falhou e o tipo do erro,
            nunca o texto. A empresa que hospeda o site pode registrar o endereço, o horário e a rota de cada pedido, como em qualquer site.
          </p>
          <p>Quando você busca fontes, só o termo que você digitou vai para o Firecrawl, um serviço de busca. O caderno e a conversa não vão.</p>
        </section>
        <section>
          <h3>Quando você fala</h3>
          <p>
            O botão do microfone usa o reconhecimento de fala do próprio navegador. É o navegador que decide onde o áudio vira texto: no Chrome, por padrão, o
            áudio vai para um serviço do Google, a empresa do navegador, e volta como texto. O Pupilo não recebe nem grava o áudio, só o texto que aparece no
            campo, que você pode corrigir antes de enviar e que segue o mesmo caminho de uma mensagem digitada.
          </p>
          <p>
            Se esse serviço não responde, o microfone passa a usar o reconhecimento de fala do próprio aparelho, quando o navegador tem um. O navegador pode
            pedir para baixá-lo uma vez; com ele, o áudio não sai do aparelho.
          </p>
          <p>
            A voz do pupilo usa só vozes instaladas no seu aparelho. Se o navegador não tem uma voz em português do Brasil no aparelho, o pupilo não fala. O
            botão de silenciar guarda a sua escolha neste navegador.
          </p>
        </section>
        <section>
          <h3>Para famílias e escolas</h3>
          <p>O Pupilo pode ser usado por estudantes menores de idade. Este trecho é para quem cuida deles.</p>
          <p>O Pupilo não tem conta e não pede nome, e-mail nem senha. Também não pergunta idade nem escola.</p>
          <p>
            O que o estudante escreve ou dita vai para o servidor do Pupilo e, de lá, para um modelo de linguagem da Anthropic, que gera a resposta. O servidor
            do Pupilo não grava esse texto. A Anthropic guarda o que recebe segundo as regras dela.
          </p>
          <p>
            Quando o estudante usa o microfone, é o navegador que transforma a fala em texto. No Chrome, por padrão, o áudio vai para um serviço do Google. O
            Pupilo recebe só o texto.
          </p>
          <p>
            Os cadernos, as conversas e as provas ficam só no navegador do aparelho usado. Num computador compartilhado, quem abrir o mesmo navegador depois vê
            os pupilos que ficaram ali. Para apagar, use “Apagar” no menu “…” de cada pupilo, ou “Apagar tudo deste navegador”, nesta página, ou apague os dados
            deste site nas configurações do navegador.
          </p>
          <p>
            O pupilo é uma inteligência artificial e não corrige o que o estudante ensina. Um fato errado fica no caderno até alguém ler. Vale ler o caderno
            junto com o estudante.
          </p>
          <p>O Pupilo não tem sequência de dias, ranking, pontos por tempo de uso nem notificações.</p>
          <p>Peça ao estudante que não escreva dados pessoais, dele ou de outras pessoas.</p>
          <p>
            Esta página descreve o que o Pupilo faz. Ela não é orientação jurídica e não afirma que o Pupilo cumpre alguma lei. O Pupilo não pede autorização de
            responsável.
          </p>
        </section>
        <section>
          <h3>Levar um pupilo para outro navegador</h3>
          <p>
            “Exportar” baixa um arquivo com um pupilo: o caderno, a conversa e as provas que ele fez. O arquivo não passa pelo servidor do Pupilo e não leva as
            provas lacradas, então a próxima prova do pupilo importado é escrita de novo. Quem abrir o arquivo lê o caderno e a conversa: envie só para quem
            você quer que leia. “Importar um pupilo” lê um arquivo desses e guarda o pupilo neste navegador, ao lado dos que já estão aqui.
          </p>
          <Transfer />
        </section>
        <section>
          <h3>Como apagar</h3>
          <p>
            Em “Apagar”, no menu “…” de cada pupilo, você apaga um pupilo por vez: o caderno, a conversa, as provas e o diploma dele somem deste navegador. O
            botão abaixo apaga tudo de uma vez: os pupilos, as conversas, as provas e as preferências deste navegador. Apagar os dados deste site nas
            configurações do navegador faz o mesmo. Como nada fica guardado no servidor do Pupilo, não há cópia para recuperar.
          </p>
          <EraseAll />
        </section>
        <section>
          <h3>Um pedido</h3>
          <p>Não escreva dados pessoais nas conversas, nem os seus nem os de outras pessoas. Tudo o que você escreve é enviado ao modelo de linguagem.</p>
        </section>
      </div>
    </Section>
  )
}
