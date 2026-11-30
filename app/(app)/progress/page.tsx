import { Overview } from '../../../components/insights/Insights'

export const metadata = { title: 'Progresso · Pupilo' }

/** Progresso opens on its first sub-page, "Visão geral"; on a phone it is the list of sub-pages. */
export default function ProgressPage() {
  return <Overview />
}
