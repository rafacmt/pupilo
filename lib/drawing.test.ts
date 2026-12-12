import { describe, expect, it } from 'vitest'
import { drawn, ERASER, inked, paint, paintImage, paintLive, type Stroke, WHAT_IS_THIS } from './drawing'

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

  it('paints each settled pen curve once while previewing its unfinished tip', () => {
    const ink = recorder()
    const tip = recorder()
    const stroke: Stroke = { tool: 'pen', color: '#000', points: [] }
    let bounds: ReturnType<typeof paintLive> | null = null
    for (let i = 0; i < 10; i++) {
      stroke.points.push([i / 10, i / 10])
      bounds = paintLive(ink.context, tip.context, stroke, 100, 100, 2, bounds)
    }
    const restored = recorder()
    paint(restored.context, [stroke], 100, 100, 2)
    const curves = (calls: string[]) => calls.filter((call) => call.startsWith('quadraticCurveTo'))
    expect(curves(ink.calls)).toEqual(curves(restored.calls))
    expect(curves(ink.calls)).toHaveLength(8)
    expect(bounds).toEqual([83, 83, 9, 9])
    expect(tip.calls).toContain('clearRect(73,73,9,9)')
    expect(tip.calls.slice(-4)).toEqual(['moveTo(85,85)', 'lineTo(90,90)', 'stroke()', 'globalCompositeOperation=source-over'])

    const resized = recorder()
    paintLive(resized.context, tip.context, stroke, 100, 100, 2, null, 1)
    expect(curves(resized.calls)).toEqual(curves(restored.calls))
  })

  it('keeps a shape being resized entirely in the preview', () => {
    const ink = recorder()
    const tip = recorder()
    paintLive(
      ink.context,
      tip.context,
      {
        tool: 'rect',
        color: '#000',
        points: [
          [0, 0],
          [0.5, 0.5],
        ],
      },
      100,
      100,
      2,
      [0, 0, 20, 20],
    )
    expect(ink.calls).toEqual([])
    expect(tip.calls).toContain('clearRect(0,0,20,20)')
    expect(tip.calls).toContain('rect(0,0,50,50)')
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

describe('inked', () => {
  const sheet = (w: number, h: number, ink: [number, number][]) => {
    const data = new Uint8ClampedArray(w * h * 4).fill(255)
    for (const [x, y] of ink) data.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 3)
    return data
  }

  it('boxes the inked pixels with a margin, kept inside the image', () => {
    expect(
      inked(
        sheet(10, 10, [
          [3, 4],
          [5, 6],
        ]),
        10,
        10,
        1,
      ),
    ).toEqual({ x: 0.2, y: 0.3, w: 0.5, h: 0.5 })
    expect(inked(sheet(10, 10, [[0, 9]]), 10, 10, 2)).toEqual({ x: 0, y: 0.7, w: 0.3, h: 0.3 })
  })

  it('finds nothing on blank paper', () => {
    expect(inked(sheet(4, 4, []), 4, 4, 1)).toBeNull()
  })
})

describe('paintImage', () => {
  const pen: Stroke = {
    tool: 'pen',
    color: '#1c1c1c',
    points: [
      [0.1, 0.1],
      [0.5, 0.2],
      [0.9, 0.8],
    ],
  }

  it('paints white paper and the strokes only, as before the ruling existed: the ruling on screen never enters the image', () => {
    const image = recorder()
    const layer = recorder()
    paintImage(image.context, [pen], 480, 360, 4, null, layer.context)
    const strokes = recorder()
    paint(strokes.context, [pen], 480, 360, 4)
    expect(layer.calls).toEqual(strokes.calls)
    expect(image.calls.slice(0, 2)).toEqual(['fillStyle=#fff', 'fillRect(0,0,480,360)'])
    expect(image.calls.at(-1)).toMatch(/^drawImage\(/)
  })

  it("keeps the eraser on the strokes' own layer, so it never takes away the paper or the earlier drawing", () => {
    const image = recorder()
    const layer = recorder()
    const rubbing: Stroke = { tool: 'eraser', color: '#1c1c1c', points: pen.points }
    paintImage(image.context, [pen, rubbing], 480, 360, 4, {} as CanvasImageSource, layer.context)
    expect(image.calls).not.toContain('globalCompositeOperation=destination-out')
    expect(image.calls.filter((call) => call.startsWith('drawImage'))).toHaveLength(2)
    expect(layer.calls).toContain('globalCompositeOperation=destination-out')
  })
})

describe('eraser', () => {
  const line = (tool: Stroke['tool']): Stroke => ({
    tool,
    color: '#f00',
    points: [
      [0, 0],
      [1, 1],
    ],
  })

  it('clears what is under it at its own width, after the pen strokes before it, and leaves the canvas drawing normally', () => {
    const { calls, context } = recorder()
    paint(context, [line('pen'), line('eraser'), line('pen')], 100, 100, 2)
    const modes = calls.filter((call) => call.startsWith('globalCompositeOperation') || call.startsWith('lineWidth'))
    expect(modes).toEqual([
      'globalCompositeOperation=source-over',
      'lineWidth=2',
      'globalCompositeOperation=destination-out',
      `lineWidth=${2 * ERASER}`,
      'globalCompositeOperation=source-over',
      'lineWidth=2',
      'globalCompositeOperation=source-over',
    ])
  })

  it('counts a drawing with only eraser strokes as empty', () => {
    expect(drawn([])).toBe(false)
    expect(drawn([line('eraser'), line('eraser')])).toBe(false)
    expect(drawn([line('eraser'), line('circle')])).toBe(true)
  })
})
