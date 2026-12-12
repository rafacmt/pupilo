import Link from 'next/link'
import { DemoTeacher } from '../../../components/escola/DemoTeacher'
import { Localized } from '../../../components/shell/Localized'
import { Page } from '../../../components/shell/Page'

export const metadata = { title: 'Escola · Pupilo' }
export const dynamic = 'force-dynamic'

export default function EscolaPage() {
  return (
    <Page
      title={{ pt: 'Escola', en: 'School' }}
      line={<Localized pt="Para o professor: a turma, o código e o painel de lacunas." en="For the teacher: the class, its code and the panel of gaps." />}
    >
      <DemoTeacher />
      <p className="muted small">
        <Link href="/class">
          <Localized pt="Sou aluno: entrar com o código da turma" en="I'm a student: join with the class code" />
        </Link>
      </p>
    </Page>
  )
}
