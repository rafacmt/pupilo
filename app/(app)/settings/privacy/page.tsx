import { PageShell } from '../../../../components/onboarding/PageShell'
import styles from '../../../../components/onboarding/PageShell.module.css'

export const metadata = { title: 'Privacidade e dados · Pupilo' }

/** Every statement here was checked against the code: storage in lib/storage.ts, preferences in lib/preferences.ts, the room's turn request in components/room/Room.tsx, the diploma in components/diploma/DiplomaPage.tsx, speech in components/room/useVoice.ts (recognition where the browser runs it, per MDN's SpeechRecognition notes; local voices only), what each route receives in app/api, and the logs in app/api/input.ts. */
export default function Privacy() {
  return (
    <PageShell title="Privacidade e dados">
      <div className={styles.prose}>
        <section>
          <p>O Pupilo não tem conta. Você não informa nome, e-mail nem senha.</p>
        </section>
        <section>
          <h2>O que fica no seu navegador</h2>
          <p>
            Os seus pupilos, os cadernos, as conversas, as provas, os dias em que você ensinou e as contagens das conquistas ficam guardados só neste navegador,
            neste aparelho, no armazenamento local do site. Eles não aparecem em outro aparelho nem em outro navegador. O Pupilo não usa cookies.
          </p>
          <p>
            As suas preferências (a voz do pupilo, o movimento, o tamanho do texto, as áreas que você quer estudar e se prefere ensinar falando ou escrevendo) e
            a resposta a “Quanto você já sabe?” também ficam só aqui. Nenhuma delas vai para o servidor.
          </p>
          <p>
            O nome que você escreve no diploma de um pupilo fica só na página aberta: não é guardado nem enviado, e imprimir ou salvar a imagem não faz nenhum
            pedido.
          </p>
        </section>
        <section>
          <h2>O que sai do seu navegador</h2>
          <p>
            Cada mensagem que você envia vai para o servidor do Pupilo junto com o assunto, o caderno do pupilo, a última fala dele, o palpite que ele espera
            você confirmar e as dúvidas da última prova. A conversa inteira não vai. De lá, esse texto vai para um modelo de linguagem da Anthropic, que gera a
            resposta; a Anthropic guarda o que recebe segundo as regras dela.
          </p>
          <p>
            O servidor do Pupilo não grava as suas mensagens nem os cadernos. Para limitar abusos, ele mantém na memória o endereço IP e a hora dos últimos
            pedidos; isso não vai para o disco e some quando o servidor reinicia. Quando algo dá errado, ele registra só qual rota falhou e o tipo do erro,
            nunca o texto. A empresa que hospeda o site pode registrar o endereço, o horário e a rota de cada pedido, como em qualquer site.
          </p>
          <p>Quando você busca fontes, só o termo que você digitou vai para o Firecrawl, um serviço de busca. O caderno e a conversa não vão.</p>
        </section>
        <section>
          <h2>Quando você fala</h2>
          <p>
            O botão do microfone usa o reconhecimento de fala do próprio navegador. É o navegador que decide onde o áudio vira texto: no Chrome, por padrão, o
            áudio vai para um serviço do Google, a empresa do navegador, e volta como texto. O Pupilo não recebe nem grava o áudio, só o texto que aparece no
            campo, que você pode corrigir antes de enviar e que segue o mesmo caminho de uma mensagem digitada.
          </p>
          <p>
            A voz do pupilo usa só vozes instaladas no seu aparelho. Se o navegador não tem uma voz em português do Brasil no aparelho, o pupilo não fala. O
            botão de silenciar guarda a sua escolha neste navegador.
          </p>
        </section>
        <section>
          <h2>Como apagar</h2>
          <p>
            Em Meu conhecimento você apaga um pupilo por vez: o caderno, a conversa e as provas dele somem deste navegador. Apagar os dados deste site nas
            configurações do navegador apaga tudo de uma vez. Como nada fica guardado no servidor do Pupilo, não há cópia para recuperar.
          </p>
        </section>
        <section>
          <h2>Um pedido</h2>
          <p>Não escreva dados pessoais nas conversas, nem os seus nem os de outras pessoas. Tudo o que você escreve é enviado ao modelo de linguagem.</p>
        </section>
      </div>
    </PageShell>
  )
}
