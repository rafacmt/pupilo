import { PageShell } from '../../components/onboarding/PageShell'
import styles from '../../components/onboarding/PageShell.module.css'

export const metadata = { title: 'Privacidade · Pupilo' }

/** Every statement here was checked against the code: storage in lib/storage.ts, what each route receives in app/api, and the logs in app/api/input.ts. */
export default function Privacy() {
  return (
    <PageShell title="Privacidade">
      <div className={styles.prose}>
        <section>
          <p>O Pupilo não tem conta. Você não informa nome, e-mail nem senha.</p>
        </section>
        <section>
          <h2>O que fica no seu navegador</h2>
          <p>
            Os seus pupilos, os cadernos, as conversas e as provas ficam guardados só neste navegador, neste aparelho, no armazenamento local do site. Eles não
            aparecem em outro aparelho nem em outro navegador. O Pupilo não usa cookies.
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
