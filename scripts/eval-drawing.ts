import { readFileSync } from 'node:fs'
import { look } from '../lib/core/look'

/**
 * Checks the look step on ten drawings in `data/drawings/`, each with the text a user might send with it. A case that
 * should ask passes when the returned part's centre falls inside one of the expected areas; a case that should not ask
 * passes when no part comes back. Areas are shares of the 480 by 360 sheet. One request to the model per case.
 */
const area = (x: number, y: number, w: number, h: number) => ({ x: x / 480, y: y / 360, w: w / 480, h: h / 360 })
const CASES = [
  { drawing: 'sun-earth-labelled', message: 'A Terra gira em volta do Sol.', asks: [] },
  { drawing: 'sun-earth-bare', message: 'A Terra gira em volta do Sol.', asks: [area(60, 120, 120, 120), area(355, 155, 50, 50)] },
  { drawing: 'circle-and-square', message: 'O círculo é a Lua.', asks: [area(300, 120, 120, 120)] },
  { drawing: 'one-circle', message: 'Isso é a Lua.', asks: [] },
  { drawing: 'one-line', message: 'Fiz um traço para mostrar o caminho do rio.', asks: [] },
  { drawing: 'water-vapour-labelled', message: 'A água vira vapor quando esquenta.', asks: [] },
  { drawing: 'water-vapour-cloud', message: 'A água vira vapor quando esquenta.', asks: [area(280, 45, 145, 100)] },
  { drawing: 'numbers', message: 'Com juros de 10%, 100 vira 110.', asks: [] },
  { drawing: 'triangle-unrelated', message: 'Os rios correm para o mar.', asks: [area(120, 80, 240, 200)] },
  { drawing: 'a-bigger-b', message: 'A é maior que B.', asks: [] },
]

let passed = 0
for (const c of CASES) {
  const image = `data:image/webp;base64,${readFileSync(`data/drawings/${c.drawing}.webp`).toString('base64')}`
  const box = await look(image, c.message)
  const cx = box && box.x + box.w / 2
  const cy = box && box.y + box.h / 2
  const inside = box && c.asks.some((a) => cx !== null && cy !== null && cx >= a.x && cx <= a.x + a.w && cy >= a.y && cy <= a.y + a.h)
  const ok = c.asks.length ? Boolean(inside) : box === null
  if (ok) passed++
  const shown = box ? `asked at ${[box.x, box.y, box.w, box.h].map((n) => n.toFixed(2)).join(' ')}` : 'no question'
  console.log(`${ok ? 'pass' : 'FAIL'}  ${c.drawing.padEnd(22)} ${c.asks.length ? 'should ask' : 'should not'}  ${shown}`)
}
console.log(`\n${passed} of ${CASES.length} cases passed`)
