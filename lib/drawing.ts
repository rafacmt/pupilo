/** A point of a stroke, as a share of the canvas width and height, so a drawing redraws at any size. */
export type Stroke = [number, number][]

/** The largest drawing kept with a message, in characters of its data URL. The browser storage holds about 5 MB for every pupil together. */
export const DRAWING_MAX = 200_000
export const DRAWING_WIDTH = 480

/** Only an inline WebP or PNG may be shown as a drawing, so an imported file cannot point an image at an address. */
export const isDrawing = (value: string) => value.length <= DRAWING_MAX && /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+=*$/.test(value)

/** Draws the strokes as round lines of `width` pixels on a canvas of `w` by `h`. */
export function paint(context: CanvasRenderingContext2D, strokes: Stroke[], w: number, h: number, width: number) {
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = width
  for (const stroke of strokes) {
    context.beginPath()
    context.moveTo(stroke[0][0] * w, stroke[0][1] * h)
    for (const [x, y] of stroke.length > 1 ? stroke.slice(1) : [[stroke[0][0] + 0.0001, stroke[0][1]]]) context.lineTo(x * w, y * h)
    context.stroke()
  }
}

/** The pupil's fixed question beside a part of the drawing the text did not explain. It names nothing. */
export const WHAT_IS_THIS = 'O que é isto aqui?'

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
