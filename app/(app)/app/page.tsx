import { Shelf } from '../../../components/shelf/Shelf'
import { FirstTour } from '../../../components/tour/Tour'

export const metadata = { title: 'Prateleira · Pupilo' }

export default function Home() {
  return (
    <>
      <Shelf />
      <FirstTour />
    </>
  )
}
