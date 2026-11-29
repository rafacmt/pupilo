import { ExamsPage } from '../../../../../components/exams/ExamsPage'

export const metadata = { title: 'Provas · Pupilo' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ExamsPage id={(await params).id} />
}
