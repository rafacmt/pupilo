import { ClassPanel } from '../../../../../components/escola/ClassPanel'

export const metadata = { title: 'Turma · Pupilo Escola' }
export const dynamic = 'force-dynamic'

export default async function ClassPanelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ClassPanel id={id} />
}
