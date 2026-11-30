import { PageShell } from '../../components/onboarding/PageShell'
import styles from '../../components/onboarding/PageShell.module.css'

export const metadata = { title: 'Privacidade · Pupilo' }

/** Every statement here was checked against the code: storage in lib/storage.ts, preferences in lib/preferences.ts and the room's turn request in components/room/Room.tsx, speech in components/room/useVoice.ts (recognition where the browser runs it, per MDN's SpeechRecognition notes; local voices only), what each route receives in app/api, and the logs in app/api/input.ts. */
export default function Privacy() {
  return (
    <PageShell title="Privacidade">
      <div className={styles.prose}>
        <section>
          <p>O pupilo é uma inteligência artificial. Ele usa um modelo de linguagem para anotar o que você ensina e para responder com base só nisso.</p>
          <p>O Pupilo não tem conta. Você não informa nome, e-mail nem senha.</p>
        </section>
        <section>
          <h2>O Que Fica no Seu Navegador</h2>
          <p>
            Os seus pupilos, os cadernos, as conversas, as provas e as suas conquistas ficam guardados só neste navegador, neste aparelho, no armazenamento
            local do site. Eles não aparecem sozinhos em outro aparelho nem em outro navegador. O Pupilo não usa cookies.
          </p>
          <p>Um desenho que você anexa a uma mensagem fica guardado na conversa, neste navegador.</p>
          <p>
            Em Seu Conhecimento, “Exportar” baixa um arquivo com um pupilo: o caderno, a conversa e as provas dele. O arquivo não passa pelo servidor do Pupilo.
            Quem abrir o arquivo lê o caderno e a conversa, então envie só para quem você quer que leia. “Importar Pupilo” lê um arquivo desses e guarda o
            pupilo neste navegador.
          </p>
          <p>
            As suas preferências (a voz do pupilo, o movimento e o tamanho do texto) e a resposta a “Quanto você já sabe?” também ficam só aqui. Nenhuma delas
            vai para o servidor.
          </p>
        </section>
        <section>
          <h2>O Que Sai do Seu Navegador</h2>
          <p>
            Cada mensagem que você envia vai para o servidor do Pupilo junto com o assunto, o caderno do pupilo, a última fala dele, o palpite que ele espera
            você confirmar e as dúvidas da última prova. A conversa inteira não vai. De lá, esse texto vai para um modelo de linguagem da Anthropic, que gera a
            resposta. A Anthropic guarda o que recebe segundo as regras dela.
          </p>
          <p>
            O servidor do Pupilo não grava as suas mensagens nem os cadernos. Para limitar abusos, ele mantém na memória o endereço IP e a hora dos últimos
            pedidos. Isso não vai para o disco e some quando o servidor reinicia. Quando algo dá errado, ele registra só qual rota falhou e o tipo do erro,
            nunca o texto. A empresa que hospeda o site pode registrar o endereço, o horário e a rota de cada pedido, como em qualquer site.
          </p>
          <p>
            Se a mensagem leva um desenho, a imagem vai junto, e o modelo da Anthropic a recebe uma vez, para dizer que parte do desenho o seu texto não
            explica. Ele devolve só a posição dessa parte, nenhuma palavra; o pupilo mostra o recorte e pergunta o que é. O servidor do Pupilo não grava a
            imagem.
          </p>
          <p>Quando você busca fontes, só o termo que você digitou vai para o Firecrawl, um serviço de busca. O caderno e a conversa não vão.</p>
        </section>
        <section>
          <h2>Quando Você Fala</h2>
          <p>
            O botão do microfone usa o reconhecimento de fala do próprio navegador. É o navegador que decide onde o áudio vira texto: no Chrome, por padrão, o
            áudio vai para um serviço do Google, a empresa do navegador, e volta como texto. O Pupilo não recebe nem grava o áudio, só o texto que aparece no
            campo, que você pode corrigir antes de enviar e que segue o mesmo caminho de uma mensagem digitada.
          </p>
          <p>
            Se esse serviço não responder, o Pupilo passa a usar o reconhecimento de fala no próprio aparelho, quando o navegador tem um. Aí o áudio não sai do
            aparelho. Se faltar o pacote de português, cerca de 300 MB, o navegador só o baixa depois que você toca no microfone.
          </p>
          <p>
            A voz do pupilo usa só vozes instaladas no seu aparelho. Se o navegador não tem uma voz em português do Brasil no aparelho, o pupilo não fala. A voz
            do pupilo começa desligada, e o botão que a liga guarda a sua escolha neste navegador.
          </p>
        </section>
        <section>
          <h2>Como Apagar</h2>
          <p>
            Em Seu Conhecimento você apaga um pupilo por vez. O caderno, a conversa e as provas dele somem deste navegador, e as conquistas que você ganhou com
            ele continuam. Por alguns segundos você pode desfazer com “Desfazer”. Apagar os dados deste site nas configurações do navegador apaga tudo de uma
            vez. Como nada fica guardado no servidor do Pupilo, depois disso não há cópia para recuperar.
          </p>
        </section>
        <section>
          <h2>Um Pedido</h2>
          <p>Não escreva dados pessoais nas conversas, nem os seus nem os de outras pessoas. Tudo o que você escreve é enviado ao modelo de linguagem.</p>
        </section>
      </div>
    </PageShell>
  )
}
