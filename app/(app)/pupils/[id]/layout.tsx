import type { ReactNode } from 'react'
import { PupilFrame } from '../../../../components/shell/PupilFrame'

export const metadata = { title: 'Aula · Pupilo' }

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  return <PupilFrame id={(await params).id}>{children}</PupilFrame>
}
