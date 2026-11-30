import Link from 'next/link'
import { Section } from '../shell/Section'
import { EraseAll } from './EraseAll'
import { Transfer } from './Transfer'

/** "Seus dados" in Ajustes: what stays in this browser, then export, import and erase; the full text is on /privacy. */
export function YourData() {
  return (
    <Section title="Seus dados" line="Os pupilos, as conversas, as provas e estas escolhas ficam só neste navegador. Nada fica no servidor do Pupilo.">
      <Transfer />
      <EraseAll />
      <div>
        <Link className="quiet" href="/settings/privacy">
          Como o Pupilo trata seus dados
        </Link>
      </div>
    </Section>
  )
}
