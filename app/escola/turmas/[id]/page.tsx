import { ClassDashboard } from '../../../../components/escola/ClassDashboard'

export const metadata = { title: 'Pupilo Escola', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ClassDashboard id={id} />
}
