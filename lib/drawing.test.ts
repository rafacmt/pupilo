import { describe, expect, it } from 'vitest'
import { paint, type Stroke, WHAT_IS_THIS } from './drawing'

function recorder() {
  const calls: string[] = []
  const context = new Proxy({} as Record<string, unknown>, {
    get:
      (_, name: string) =>
      (...args: number[]) =>
        calls.push(`${name}(${args.map((n) => Math.round(n)).join(',')})`),
    set: (_, name: string, value) => {
      calls.push(`${name}=${value}`)
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { calls, context }
}

describe('paint', () => {
  it('curves a pen line through the midpoints of its points', () => {
    const { calls, context } = recorder()
    const pen: Stroke = {
      tool: 'pen',
      color: '#000',
      points: [
        [0, 0],
        [0.5, 0],
        [1, 1],
      ],
    }
    paint(context, [pen], 100, 100, 2)
    expect(calls).toContain('moveTo(0,0)')
    expect(calls).toContain('quadraticCurveTo(50,0,75,50)')
    expect(calls).toContain('lineTo(100,100)')
  })

  it('draws a shape inside the box of its first and last point, in its colour', () => {
    const { calls, context } = recorder()
    paint(
      context,
      [
        {
          tool: 'rect',
          color: '#f00',
          points: [
            [0.1, 0.1],
            [0.5, 0.3],
          ],
        },
        {
          tool: 'circle',
          color: '#00f',
          points: [
            [0.6, 0.6],
            [0.2, 0.2],
          ],
        },
      ],
      100,
      100,
      2,
    )
    expect(calls).toContain('strokeStyle=#f00')
    expect(calls).toContain('rect(10,10,40,20)')
    expect(calls).toContain('ellipse(40,40,20,20,0,0,6)')
  })
})

it('asks the same fixed question in either language, naming nothing', () => {
  expect(WHAT_IS_THIS.pt).toBe('O que é isto aqui?')
  expect(WHAT_IS_THIS.en).toBe('What is this here?')
})
