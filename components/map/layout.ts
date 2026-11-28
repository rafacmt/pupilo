import type { KnowledgeMap } from '../../lib/map'

type NodeKind = 'prior' | 'taught' | 'guess'
type Placed = { n: number; kind: NodeKind; x: number; y: number }
type Layout = { capacity: number; nodes: Placed[]; open: { text: string; x: number; y: number }[] }

const CAPACITIES = [8, 14, 20, 30, 40]
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const FACTS_RADIUS = 0.74
const OPEN_RADIUS = 0.93
const OPEN_SLOTS = 6

/**
 * Where each entry of the map sits, in a square from -1 to 1. An entry's place comes from its own number alone,
 * on a sunflower spiral, so teaching or removing a fact moves no other. The spiral is sized for 8, 14, 20, 30
 * or 40 entries and only changes size when the highest number crosses one of those. Open questions sit on the rim.
 */
export function layoutOf(map: KnowledgeMap): Layout {
  const highest = Math.max(0, ...map.facts.map((f) => f.n))
  const capacity = CAPACITIES.find((c) => highest <= c) ?? highest
  const nodes = map.facts.map((f): Placed => {
    const radius = FACTS_RADIUS * Math.sqrt(f.n / capacity)
    const angle = f.n * GOLDEN_ANGLE
    return { n: f.n, kind: f.from ? 'guess' : f.prior ? 'prior' : 'taught', x: radius * Math.cos(angle), y: radius * Math.sin(angle) }
  })
  const open = map.open.map((text, i) => {
    const angle = ((i % OPEN_SLOTS) + 0.5) * ((2 * Math.PI) / OPEN_SLOTS) + Math.floor(i / OPEN_SLOTS) * (Math.PI / OPEN_SLOTS)
    return { text, x: OPEN_RADIUS * Math.cos(angle), y: OPEN_RADIUS * Math.sin(angle) }
  })
  return { capacity, nodes, open }
}
