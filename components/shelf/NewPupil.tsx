'use client'

import { useRouter } from 'next/navigation'
import { usePupils } from '../../lib/storage'
import { FirstRun } from '../onboarding/FirstRun'

/** "Novo Pupilo": the first run as a full page, from the name on. Back from the name returns to the shelf. */
export function NewPupil() {
  const [, update] = usePupils()
  const router = useRouter()
  return (
    <main>
      <FirstRun
        leave={() => router.push('/')}
        start={(pupil) => {
          update((all) => [...all, pupil])
          router.push(`/pupils/${pupil.id}`)
        }}
      />
    </main>
  )
}
