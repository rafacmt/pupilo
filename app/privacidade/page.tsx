import { Document } from '../../components/site/Document'
import { PRIVACY } from '../../components/site/documents'

export const metadata = { title: 'Política de privacidade · Pupilo' }

export default function Page() {
  return <Document doc={PRIVACY} />
}
