import { ManagePage } from '../../../../../components/manage/ManagePage'

export const metadata = { title: 'Gerenciar · Pupilo' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ManagePage id={(await params).id} />
}
