import { DiplomaPage } from '../../../../../components/diploma/DiplomaPage'

export const metadata = { title: 'Diploma · Pupilo' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <DiplomaPage id={(await params).id} />
}
