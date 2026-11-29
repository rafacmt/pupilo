import { NotebookPage } from '../../../../../components/notebook/NotebookPage'

export const metadata = { title: 'Caderno · Pupilo' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <NotebookPage id={(await params).id} />
}
