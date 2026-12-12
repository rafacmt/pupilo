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

/**
 * A pen line through its points, an eraser line that takes away the strokes under it, or a rectangle or an ellipse inside
 * the box of its first and last point. `size` is a multiple of the tool's own width, 1 when missing.
 */
export type Stroke = { tool: 'pen' | 'eraser' | 'rect' | 'circle'; color: string; points: Point[]; size?: number }

/** How many pen widths wide the eraser is. */
export const ERASER = 6

/** The sizes each tool offers, as multiples of its own width. */
export const SIZES = [0.5, 1, 2, 3]

/** The width a stroke is drawn at, in pixels, on a canvas whose pen width is `width`. */
export const strokeWidth = ({ tool, size = 1 }: Pick<Stroke, 'tool' | 'size'>, width: number) => width * size * (tool === 'eraser' ? ERASER : 1)

/**
 * The end of a box from `start` toward `end` made square on screen, its side the longer of the two, on a canvas `aspect`
 * times as wide as it is high: points are shares of the width and the height, so equal shares would not be square.
 */
export function square(start: Point, end: Point, aspect: number): Point {
  const dx = (end[0] - start[0]) * aspect
  const dy = end[1] - start[1]
  const side = Math.max(Math.abs(dx), Math.abs(dy))
  return [start[0] + ((dx < 0 ? -1 : 1) * side) / aspect, start[1] + (dy < 0 ? -1 : 1) * side]
}

/** The box of a square centred on `at`, `side` a share of the canvas width, on a canvas `aspect` times as wide as it is high. */
export function placed(at: Point, side: number, aspect: number): [Point, Point] {
  const [x, y] = [side / 2, (side * aspect) / 2]
  return [
    [at[0] - x, at[1] - y],
    [at[0] + x, at[1] + y],
  ]
}

/** The four corners of a shape's box, clockwise from the top left; the one across from corner `i` is `(i + 2) % 4`. */
export function corners({ points }: Stroke): Point[] {
  const [[a, b], [c, d]] = [points[0], points[points.length - 1]]
  const [x0, x1, y0, y1] = [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)]
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ]
}

/** Whether the strokes leave anything on the paper: an eraser alone draws nothing. */
export const drawn = (strokes: Stroke[]) => strokes.some((s) => s.tool !== 'eraser')

/** Sets the context to draw `stroke`: its colour at `width`, or, for the eraser, clearing what is under it at its own width. */
function brush(context: CanvasRenderingContext2D, stroke: Stroke, width: number) {
  const erasing = stroke.tool === 'eraser'
  context.globalCompositeOperation = erasing ? 'destination-out' : 'source-over'
  context.strokeStyle = erasing ? '#000' : stroke.color
  context.lineWidth = strokeWidth(stroke, width)
}

/** The largest drawing kept with a message, in characters of its data URL. The browser storage holds about 5 MB for every pupil together. */
export const DRAWING_MAX = 200_000
export const DRAWING_WIDTH = 480

/** Only an inline WebP or PNG may be shown as a drawing, so an imported file cannot point an image at an address. */
export const isDrawing = (value: string) => value.length <= DRAWING_MAX && /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+=*$/.test(value)

const midpoint = ([x, y]: Point, [u, v]: Point): Point => [(x + u) / 2, (y + v) / 2]

function curve(context: CanvasRenderingContext2D, points: Point[], i: number, w: number, h: number) {
  const [x, y] = points[i]
  const [mx, my] = midpoint(points[i], points[i + 1])
  context.quadraticCurveTo(x * w, y * h, mx * w, my * h)
}

/**
 * Draws the strokes as round lines of `width` pixels on a canvas of `w` by `h`. A pen line curves through the midpoints
 * of its points, which smooths the jitter of a hand. An eraser clears what is already on this canvas, so the strokes
 * belong on a canvas of their own, above the paper and any earlier drawing.
 */
export function paint(context: CanvasRenderingContext2D, strokes: Stroke[], w: number, h: number, width: number) {
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (const stroke of strokes) {
    const { tool, points } = stroke
    const [[x0, y0], [x1, y1]] = [points[0], points[points.length - 1]].map(([x, y]) => [x * w, y * h])
    brush(context, stroke, width)
    context.beginPath()
    if (tool === 'rect') context.rect(x0, y0, x1 - x0, y1 - y0)
    else if (tool === 'circle') context.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, 2 * Math.PI)
    else {
      context.moveTo(x0, y0)
      for (let i = 1; i < points.length - 1; i++) curve(context, points, i, w, h)
      context.lineTo(points.length > 1 ? x1 : x0 + 0.1, y1)
    }
    context.stroke()
  }
  context.globalCompositeOperation = 'source-over'
}

/** The paper shown behind the strokes on screen only. The image a drawing is kept and sent as is always plain white paper. */
export const RULINGS = ['plain', 'ruled', 'grid', 'dotted', 'staff'] as const
export type Ruling = (typeof RULINGS)[number]

/** The paper of every drawing kept with a message: white in either theme, since the drawing is kept as an image. */
export const PAPER = '#fff'

/** A blank canvas of `w` by `h` to paint strokes on apart from the paper. */
function newLayer(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d') as CanvasRenderingContext2D
}

/**
 * The image a drawing is kept and sent as: white paper, the earlier drawing it goes on from, then the strokes, painted
 * on their own `layer` first so the eraser takes away strokes and never the paper or the earlier drawing. The ruling on
 * screen is not part of it.
 */
export function paintImage(
  context: CanvasRenderingContext2D,
  strokes: Stroke[],
  w: number,
  h: number,
  width: number,
  base: CanvasImageSource | null,
  layer = newLayer(w, h),
) {
  context.fillStyle = PAPER
  context.fillRect(0, 0, w, h)
  if (base) context.drawImage(base, 0, 0, w, h)
  paint(layer, strokes, w, h, width)
  context.drawImage(layer.canvas, 0, 0)
}

/** Extends the ink with newly settled curves; only the last pen tip or the shape being sized lives on the transparent preview. */
export function paintLive(
  ink: CanvasRenderingContext2D,
  preview: CanvasRenderingContext2D,
  stroke: Stroke,
  w: number,
  h: number,
  width: number,
  previous: [number, number, number, number] | null,
  from = stroke.points.length - 2,
): [number, number, number, number] {
  if (previous) preview.clearRect(...previous)
  const { points } = stroke
  const end = points[points.length - 1]
  let start = points[0]
  if ((stroke.tool === 'pen' || stroke.tool === 'eraser') && points.length >= 3) {
    const i = Math.max(1, from)
    const [x, y] = i === 1 ? start : midpoint(points[i - 1], points[i])
    brush(ink, stroke, width)
    ink.lineCap = ink.lineJoin = 'round'
    ink.beginPath()
    ink.moveTo(x * w, y * h)
    for (let j = i; j < points.length - 1; j++) curve(ink, points, j, w, h)
    ink.stroke()
    ink.globalCompositeOperation = 'source-over'
    start = midpoint(points[points.length - 2], end)
    paint(preview, [{ ...stroke, points: [start, end] }], w, h, width)
  } else paint(preview, [stroke], w, h, width)
  const pad = strokeWidth(stroke, width) / 2 + 1
  const x = Math.floor(Math.min(start[0], end[0]) * w - pad)
  const y = Math.floor(Math.min(start[1], end[1]) * h - pad)
  return [x, y, Math.ceil(Math.max(start[0], end[0]) * w + pad) - x, Math.ceil(Math.max(start[1], end[1]) * h + pad) - y]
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
