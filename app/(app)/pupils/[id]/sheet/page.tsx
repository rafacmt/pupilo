import { ResultSheet } from '../../../../../components/sheet/ResultSheet'

export const metadata = { title: 'Folha para o professor · Pupilo' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ResultSheet id={(await params).id} />
}
