import type { AchievementId } from '../../lib/achievements'
import { drawSeal, type Tier } from './seal'

export type DiplomaContent = {
  title: string
  body: string
  /** Who taught the pupil; the caller decides what to write when no name was typed. */
  taught: string
  /** What happened and when, in one sentence. */
  fact: string
  seals: { id: AchievementId; tier: Tier; label: string }[]
}

const RATIO = 297 / 210
export const MAX_SEALS = 6

function lines(context: CanvasRenderingContext2D, text: string, width: number) {
  const out: string[] = []
  for (const word of text.split(' ')) {
    const last = out[out.length - 1]
    if (last !== undefined && context.measureText(`${last} ${word}`).width <= width) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  return out
}

/**
 * Draws the diploma on `canvas` as an A4 page `width` pixels wide: a frame, the title, the pupil's cover, three
 * lines of text and up to six seals in outline. Text and lines are ink on white, so it prints in black and white;
 * the cover image is the only colour. Colours and the font are read from the tokens on the canvas element.
 */
export function drawDiploma(canvas: HTMLCanvasElement, content: DiplomaContent, cover: HTMLImageElement, width = 1654) {
  const context = canvas.getContext('2d')
  if (!context) return
  const style = getComputedStyle(canvas)
  const token = (name: string) => style.getPropertyValue(name).trim()
  const [ink, muted, paper] = [token('--ink'), token('--muted'), token('--surface')]
  const w = width
  canvas.width = w
  canvas.height = Math.round(w * RATIO)

  context.fillStyle = paper
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = ink
  for (const [inset, line] of [
    [0.04, 0.004],
    [0.052, 0.0012],
  ]) {
    context.lineWidth = w * line
    context.beginPath()
    context.roundRect(w * inset, w * inset, w * (1 - 2 * inset), canvas.height - 2 * w * inset, w * (0.036 - (inset - 0.04)))
    context.stroke()
  }

  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  let y = 0
  const write = (text: string, size: number, weight: number, color: string, top: number, measure = 0.74) => {
    context.font = `${weight} ${w * size}px ${style.fontFamily}`
    context.fillStyle = color
    y = w * top
    for (const line of lines(context, text, w * measure)) {
      context.fillText(line, w / 2, y)
      y += w * size * 1.3
    }
  }
  write('Pupilo', 0.024, 600, muted, 0.125)
  write(content.title, 0.085, 600, ink, 0.225)

  const height = w * 0.5
  const wide = (height * cover.naturalWidth) / cover.naturalHeight
  context.drawImage(cover, w / 2 - wide / 2, w * 0.265, wide, height)

  write(content.body, 0.044, 600, ink, 0.85)
  write(content.taught, 0.026, 400, ink, y / w + 0.012)
  write(content.fact, 0.02, 400, muted, y / w + 0.012, 0.6)

  const seals = content.seals.slice(0, MAX_SEALS)
  const size = w * 0.085
  const step = w * 0.13
  const left = w / 2 - ((seals.length - 1) * step) / 2
  const top = Math.max(canvas.height - w * 0.3, y + w * 0.02)
  seals.forEach((seal, i) => {
    const x = left + i * step
    drawSeal(context, seal.id, Math.max(1, seal.tier) as Tier, x - size / 2, top, size, ink)
    context.font = `400 ${w * 0.014}px ${style.fontFamily}`
    context.fillStyle = muted
    lines(context, seal.label, step * 0.92).forEach((line, n) => {
      context.fillText(line, x, top + size + w * (0.026 + n * 0.018))
    })
  })
}
