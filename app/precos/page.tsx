import { Document } from '../../components/site/Document'
import { PRICING } from '../../components/site/documents'

export const metadata = { title: 'Preços · Pupilo' }

export default function Page() {
  return <Document doc={PRICING} />
}
