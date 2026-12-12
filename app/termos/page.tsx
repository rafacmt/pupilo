import { Document } from '../../components/site/Document'
import { TERMS } from '../../components/site/documents'

export const metadata = { title: 'Termos de uso · Pupilo' }

export default function Page() {
  return <Document doc={TERMS} />
}
