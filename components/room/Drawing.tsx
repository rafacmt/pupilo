'use client'

import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { DRAWING_MAX, DRAWING_WIDTH, type Point, paint, type Stroke } from '../../lib/drawing'
import { COLORS } from '../../lib/pupils'
import { useDialog } from '../dialog/useDialog'
import { type ICONS, Icon } from '../icons'
import styles from './Drawing.module.css'

// The drawing is kept as an image and shown in either theme, so its paper and ink stay fixed instead of following the page tokens.
const PAPER = '#fff'
const INK = '#1c1c1c'
const LINE = 0.008
// How far each new point moves toward the pointer: lower is smoother and lags more.
const SMOOTHING = 0.5

const TOOLS: { tool: Stroke['tool']; icon: keyof typeof ICONS; label: string }[] = [
  { tool: 'pen', icon: 'pencil', label: 'Caneta' },
  { tool: 'rect', icon: 'square', label: 'Retângulo' },
  { tool: 'circle', icon: 'ring', label: 'Círculo' },
]

// The pupils' cover colours, read from their tokens when the sheet opens, then ink and paper.
const INKS = [{ color: INK, label: 'Preto' }, ...COLORS.map(({ name, label }) => ({ color: `--pupil-${name}`, label })), { color: PAPER, label: 'Branco' }]
const swatch = (color: string) => (color.startsWith('--') ? `var(${color})` : color)
const resolve = (color: string) => (color.startsWith('--') ? getComputedStyle(document.documentElement).getPropertyValue(color).trim() : color)

/**
 * A sheet to draw on with a finger, a pen or a mouse. "Anexar" hands the drawing to the message as a small WebP. It opens
 * with the strokes in `kept` and hands its strokes to `keep` when it closes, so a drawing goes on where it was left.
 */
export function Drawing({
  attach,
  close,
  kept,
  keep,
}: {
  attach: (drawing: string) => void
  close: () => void
  kept: Stroke[]
  keep: (strokes: Stroke[]) => void
}) {
  const [strokes, setStrokes] = useState(kept)
  const {
    dismiss,
    props,
    ref: sheet,
  } = useDialog(() => {
    keep(strokes)
    close()
  })
  const canvas = useRef<HTMLCanvasElement>(null)
  const head = useRef<HTMLElement>(null)
  const pull = useRef<{ id: number; y: number; moved: boolean; last: number; lastAt: number; speed: number } | null>(null)
  const [undone, setUndone] = useState<Stroke[]>([])
  const [tool, setTool] = useState<Stroke['tool']>('pen')
  const [color, setColor] = useState(INK)
  const [picking, setPicking] = useState(false)
  const colors = useRef<HTMLDivElement>(null)
  const current = INKS.find((ink) => ink.color === color) ?? INKS[0]
  const [tooBig, setTooBig] = useState(false)
  const drawing = useRef<Stroke | null>(null)

  function redraw(all: Stroke[]) {
    const c = canvas.current
    const context = c?.getContext('2d')
    if (!c || !context) return
    c.width = c.clientWidth * devicePixelRatio
    c.height = c.clientHeight * devicePixelRatio
    context.fillStyle = PAPER
    context.fillRect(0, 0, c.width, c.height)
    paint(context, all, c.width, c.height, LINE * c.width)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw reads only the canvas ref and the strokes it is given
  useEffect(() => redraw(strokes), [strokes])

  useEffect(() => {
    if (!picking) return
    const outside = (event: globalThis.PointerEvent) => colors.current?.contains(event.target as Node) || setPicking(false)
    addEventListener('pointerdown', outside)
    return () => removeEventListener('pointerdown', outside)
  }, [picking])

  const at = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect()
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]
  }

  function down(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drawing.current = { tool, color: resolve(color), points: [at(event)] }
    redraw([...strokes, drawing.current])
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = drawing.current
    if (!stroke) return
    const [x, y] = at(event)
    if (stroke.tool === 'pen') {
      const [px, py] = stroke.points[stroke.points.length - 1]
      stroke.points.push([px + (x - px) * SMOOTHING, py + (y - py) * SMOOTHING])
    } else stroke.points[1] = [x, y]
    redraw([...strokes, stroke])
  }

  function up() {
    const stroke = drawing.current
    drawing.current = null
    if (!stroke) return
    if (stroke.tool !== 'pen' && stroke.points.length < 2) return redraw(strokes)
    setStrokes([...strokes, stroke])
    setUndone([])
  }

  function clear() {
    setStrokes([])
    setUndone([])
  }

  function undo() {
    setUndone([...undone, ...strokes.slice(-1)])
    setStrokes(strokes.slice(0, -1))
  }

  function redo() {
    setStrokes([...strokes, ...undone.slice(-1)])
    setUndone(undone.slice(0, -1))
  }

  // On a phone the sheet is pulled down by its top, past a quarter of its height or quickly, it closes. As in the notebook.
  function pullFrom(e: PointerEvent<HTMLDialogElement>) {
    const box = sheet.current?.getBoundingClientRect()
    const bottom = head.current?.getBoundingClientRect().bottom
    if (!box || !bottom || !matchMedia('(max-width: 480px)').matches) return
    if (e.clientY < box.top || e.clientY > bottom) return
    pull.current = { id: e.pointerId, y: e.clientY, moved: false, last: e.clientY, lastAt: e.timeStamp, speed: 0 }
  }

  function pullTo(e: PointerEvent<HTMLDialogElement>) {
    const p = pull.current
    const dialog = sheet.current
    if (!p || !dialog || e.pointerId !== p.id) return
    const dy = e.clientY - p.y
    if (!p.moved) {
      if (dy < -8) pull.current = null
      if (dy < 8) return
      p.moved = true
      dialog.setPointerCapture(e.pointerId)
    }
    dialog.style.translate = `0 ${Math.max(0, dy)}px`
    const speed = (e.clientY - p.last) / Math.max(1, e.timeStamp - p.lastAt)
    pull.current = { ...p, last: e.clientY, lastAt: e.timeStamp, speed }
  }

  function letGo(e: PointerEvent<HTMLDialogElement>) {
    const p = pull.current
    const dialog = sheet.current
    pull.current = null
    if (!p?.moved || !dialog) return
    const dy = e.clientY - p.y
    if (e.type === 'pointerup' && (dy > dialog.offsetHeight / 4 || p.speed > 0.5)) return dismiss()
    dialog.style.transition = 'translate var(--duration-base) var(--ease-out)'
    dialog.style.translate = ''
    dialog.addEventListener('transitionend', () => dialog.style.removeProperty('transition'), { once: true })
  }

  function done() {
    const c = canvas.current
    if (!c) return
    const out = document.createElement('canvas')
    out.width = DRAWING_WIDTH
    out.height = Math.round((DRAWING_WIDTH * c.clientHeight) / c.clientWidth)
    const context = out.getContext('2d')
    if (!context) return
    context.fillStyle = PAPER
    context.fillRect(0, 0, out.width, out.height)
    paint(context, strokes, out.width, out.height, LINE * out.width)
    const image = out.toDataURL('image/webp', 0.7)
    if (image.length > DRAWING_MAX) return setTooBig(true)
    attach(image)
    dismiss()
  }

  return (
    <dialog
      {...props}
      className={styles.dialog}
      aria-labelledby="drawing-title"
      onPointerDown={(e) => {
        props.onPointerDown(e)
        pullFrom(e)
      }}
      onPointerMove={pullTo}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <div className={styles.sheet}>
        <header ref={head} className={styles.head}>
          <h2 id="drawing-title">Desenhar</h2>
          <button type="button" className="close" aria-label="Fechar" onClick={dismiss}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <div className={styles.tools}>
          <fieldset className={styles.group} aria-label="Ferramenta">
            {TOOLS.map((t) => (
              <button
                key={t.tool}
                type="button"
                aria-pressed={tool === t.tool}
                aria-label={t.label}
                title={t.label}
                className={styles.tool}
                onClick={() => setTool(t.tool)}
              >
                <Icon name={t.icon} />
              </button>
            ))}
          </fieldset>
          <div className={styles.colors} ref={colors}>
            <button
              type="button"
              className={styles.tool}
              aria-label={`Cor: ${current.label}`}
              aria-expanded={picking}
              aria-controls="drawing-colors"
              onClick={() => setPicking(!picking)}
            >
              <span className={styles.swatch} style={{ background: swatch(color) }} />
            </button>
            {picking && (
              <fieldset id="drawing-colors" className={styles.palette} aria-label="Cor">
                {INKS.map((ink) => (
                  <button
                    key={ink.color}
                    type="button"
                    aria-pressed={color === ink.color}
                    aria-label={ink.label}
                    title={ink.label}
                    className={styles.swatch}
                    style={{ background: swatch(ink.color) }}
                    onClick={() => {
                      setColor(ink.color)
                      setPicking(false)
                    }}
                  />
                ))}
              </fieldset>
            )}
          </div>
        </div>
        <canvas
          ref={canvas}
          className={styles.paper}
          style={{ background: PAPER }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="img"
          aria-label={strokes.length ? 'Seu desenho' : 'Folha em branco para desenhar'}
        />
        {tooBig && (
          <p className="muted small" role="status">
            Este desenho ficou grande demais para guardar. Simplifique e tente de novo.
          </p>
        )}
        <div className={styles.actions}>
          <button type="button" className="quiet" disabled={!strokes.length} onClick={clear}>
            Limpar
          </button>
          <button type="button" className="round" aria-label="Desfazer" title="Desfazer" disabled={!strokes.length} onClick={undo}>
            <Icon name="undo" />
          </button>
          <button type="button" className="round" aria-label="Refazer" title="Refazer" disabled={!undone.length} onClick={redo}>
            <Icon name="redo" />
          </button>
          <button type="button" className="primary" disabled={!strokes.length} onClick={done}>
            Anexar
          </button>
        </div>
      </div>
    </dialog>
  )
}
