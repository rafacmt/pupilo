import { Overview } from '../../../components/insights/Insights'

export const metadata = { title: 'Progresso · Pupilo' }

/** Progresso opens on its first sub-page, "Visão geral"; on a phone with the rows of the other sub-pages under it. */
export default function ProgressPage() {
  return <Overview />
}
