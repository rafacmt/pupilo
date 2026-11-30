import { Room } from '../../../../components/room/Room'

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  return <Room id={(await params).id} search={Boolean(process.env.FIRECRAWL_API_KEY)} />
}
