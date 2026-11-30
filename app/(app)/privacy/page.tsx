import { Privacy } from '../../../components/manage/Privacy'
import { Page } from '../../../components/shell/Page'

export const metadata = { title: 'Privacidade · Pupilo' }

export default function PrivacyPage() {
  return (
    <Page title="Privacidade e dados">
      <Privacy />
    </Page>
  )
}
