import { z } from 'zod'
import type { Locale } from './core/locale'

const fraction = z.number().min(0).max(1)
export const drawingPart = z.object({
  source: z.number().int().nonnegative(),
  box: z.object({ x: fraction, y: fraction, w: fraction.positive(), h: fraction.positive() }).refine((b) => b.x + b.w <= 1.000001 && b.y + b.h <= 1.000001),
})
export type DrawingPart = z.infer<typeof drawingPart>

/** A point, as a share of the canvas width and height, so a drawing redraws at any size. */
export type Point = [number, number]

/** A pen line through its points, or a rectangle or an ellipse inside the box of its first and last point. */
export type Stroke = { tool: 'pen' | 'rect' | 'circle'; color: string; points: Point[] }

/** The largest drawing kept with a message, in characters of its data URL. The browser storage holds about 5 MB for every pupil together. */
export const DRAWING_MAX = 200_000
export const DRAWING_WIDTH = 480

/** Only an inline WebP or PNG may be shown as a drawing, so an imported file cannot point an image at an address. */
export const isDrawing = (value: string) => value.length <= DRAWING_MAX && /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+=*$/.test(value)

/** Draws the strokes as round lines of `width` pixels on a canvas of `w` by `h`. A pen line curves through the midpoints of its points, which smooths the jitter of a hand. */
export function paint(context: CanvasRenderingContext2D, strokes: Stroke[], w: number, h: number, width: number) {
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = width
  for (const { tool, color, points } of strokes) {
    const [[x0, y0], [x1, y1]] = [points[0], points[points.length - 1]].map(([x, y]) => [x * w, y * h])
    context.strokeStyle = color
    context.beginPath()
    if (tool === 'rect') context.rect(x0, y0, x1 - x0, y1 - y0)
    else if (tool === 'circle') context.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, 2 * Math.PI)
    else {
      context.moveTo(x0, y0)
      for (let i = 1; i < points.length - 1; i++) {
        const [[ax, ay], [bx, by]] = [points[i], points[i + 1]]
        context.quadraticCurveTo(ax * w, ay * h, ((ax + bx) / 2) * w, ((ay + by) / 2) * h)
      }
      context.lineTo(points.length > 1 ? x1 : x0 + 0.1, y1)
    }
    context.stroke()
  }
}

/** The pupil's fixed question beside a part of the drawing the text did not explain. It names nothing. */
export const WHAT_IS_THIS: Record<Locale, string> = { pt: 'O que é isto aqui?', en: 'What is this here?' }

/** The box of the inked pixels of an RGBA image on white paper, as shares of its size, with `pad` pixels around it; null when nothing is inked. */
export function inked(data: Uint8ClampedArray, w: number, h: number, pad: number) {
  let [left, top, right, bottom] = [w, h, -1, -1]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (Math.min(data[i], data[i + 1], data[i + 2]) > 235) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  if (right < 0) return null
  const [x0, y0] = [Math.max(0, left - pad), Math.max(0, top - pad)]
  const [x1, y1] = [Math.min(w, right + 1 + pad), Math.min(h, bottom + 1 + pad)]
  return { x: x0 / w, y: y0 / h, w: (x1 - x0) / w, h: (y1 - y0) / h }
}

/** The drawing cut to its strokes with a margin, so a thumbnail shows the strokes and not the empty paper; the drawing itself when nothing is inked. */
export async function trim(drawing: string): Promise<string> {
  const image = new Image()
  image.src = drawing
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const context = canvas.getContext('2d')
  if (!context) return drawing
  context.drawImage(image, 0, 0)
  const box = inked(context.getImageData(0, 0, image.width, image.height).data, image.width, image.height, Math.round(image.width * 0.04))
  return box ? crop(drawing, box) : drawing
}

/** Cuts a part of a drawing, given as shares of its width and height, into a WebP of the same scale. */
export async function crop(drawing: string, box: { x: number; y: number; w: number; h: number }): Promise<string> {
  const image = new Image()
  image.src = drawing
  await image.decode()
  const [sx, sy, sw, sh] = [box.x * image.width, box.y * image.height, box.w * image.width, box.h * image.height]
  const out = document.createElement('canvas')
  out.width = Math.round(sw)
  out.height = Math.round(sh)
  out.getContext('2d')?.drawImage(image, sx, sy, sw, sh, 0, 0, out.width, out.height)
  return out.toDataURL('image/webp', 0.7)
}
