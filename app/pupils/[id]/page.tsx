import { Room } from '../../../components/room/Room'

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  return <Room id={(await params).id} />
}
