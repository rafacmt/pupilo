'use client'

import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DRAWING_MAX, DRAWING_WIDTH, PAPER, type Point, paint, paintImage, paintLive, RULINGS, type Ruling, type Stroke, trim } from '../../lib/drawing'
import { useText } from '../../lib/i18n'
import { COLORS } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { type ICONS, Icon } from '../icons'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { IconButton } from '../ui/IconButton'
import { Swatch } from '../ui/Swatch'
import { useDialog } from '../ui/useDialog'
import styles from './Drawing.module.css'

// The drawing is kept as an image and shown in either theme, so its paper and ink stay fixed instead of following the page tokens.
const INK = '#1c1c1c'
const LINE = 0.008
// How far each new point moves toward the pointer: lower is smoother and lags more.
const SMOOTHING = 0.5

const TOOLS: { tool: Stroke['tool']; icon: keyof typeof ICONS }[] = [
  { tool: 'pen', icon: 'pencil' },
  { tool: 'rect', icon: 'square' },
  { tool: 'circle', icon: 'ring' },
]

// The pupils' cover colours, read from their tokens when the sheet opens, then ink and paper.
const INKS: { color: string; name: string }[] = [
  { color: INK, name: 'black' },
  ...COLORS.map(({ name }) => ({ color: `--pupil-${name}`, name })),
  { color: PAPER, name: 'white' },
]

const TEXT = {
  pt: {
    tools: { pen: 'Caneta', rect: 'Retângulo', circle: 'Círculo' } as Record<Stroke['tool'], string>,
    inks: { black: 'Preto', white: 'Branco', ...Object.fromEntries(COLORS.map(({ name, label }) => [name, label])) } as Record<string, string>,
    title: 'Desenhar',
    close: 'Fechar',
    tool: 'Ferramenta',
    color: 'Cor',
    ruling: 'Folha',
    rulings: { plain: 'Lisa', ruled: 'Pautada', grid: 'Quadriculada', dotted: 'Pontilhada', staff: 'Pauta musical' } as Record<Ruling, string>,
    yours: 'Seu desenho',
    blank: 'Folha em branco para desenhar',
    tooBig: 'Este desenho ficou grande demais para guardar. Simplifique e tente de novo.',
    clear: 'Limpar',
    undo: 'Desfazer',
    redo: 'Refazer',
    attach: 'Anexar',
  },
  en: {
    tools: { pen: 'Pen', rect: 'Rectangle', circle: 'Circle' },
    inks: { black: 'Black', white: 'White', ...Object.fromEntries(COLORS.map(({ name, en }) => [name, en])) },
    title: 'Draw',
    close: 'Close',
    tool: 'Tool',
    color: 'Color',
    ruling: 'Paper',
    rulings: { plain: 'Plain', ruled: 'Ruled', grid: 'Grid', dotted: 'Dotted', staff: 'Music staff' },
    yours: 'Your drawing',
    blank: 'Blank sheet to draw on',
    tooBig: 'This drawing got too big to keep. Simplify it and try again.',
    clear: 'Clear',
    undo: 'Undo',
    redo: 'Redo',
    attach: 'Attach',
  },
}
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
  base: initialPaper,
  keep,
}: {
  attach: (drawing: string) => void
  close: () => void
  kept: Stroke[]
  base: string | null
  keep: (strokes: Stroke[], base: string | null) => void
}) {
  const t = useText(TEXT)
  const [strokes, setStrokes] = useState(kept)
  const [paper, setPaper] = useState(initialPaper)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!paper) return
    const saved = new Image()
    saved.onload = () => setImage(saved)
    saved.src = paper
    return () => {
      saved.onload = null
    }
  }, [paper])
  const hasDrawing = Boolean(paper || strokes.length)
  const {
    dismiss,
    props,
    ref: sheet,
  } = useDialog(() => {
    keep(strokes, paper)
    close()
  })
  const canvas = useRef<HTMLCanvasElement>(null)
  const liveInk = useRef<HTMLCanvasElement>(null)
  const preview = useRef<HTMLCanvasElement>(null)
  const previewBounds = useRef<ReturnType<typeof paintLive> | null>(null)
  const head = useRef<HTMLElement>(null)
  const pull = useRef<{ id: number; y: number; moved: boolean; last: number; lastAt: number; speed: number } | null>(null)
  const [undone, setUndone] = useState<Stroke[]>([])
  const [tool, setTool] = useState<Stroke['tool']>('pen')
  const [color, setColor] = useState(INK)
  const [picking, setPicking] = useState<'color' | 'ruling' | null>(null)
  const colors = useRef<HTMLDivElement>(null)
  const rulings = useRef<HTMLDivElement>(null)
  const rulingButton = useRef<HTMLButtonElement>(null)
  const [{ ruling }, setPreferences] = usePreferences()
  const colorButton = useRef<HTMLButtonElement>(null)
  const current = INKS.find((ink) => ink.color === color) ?? INKS[0]
  const [tooBig, setTooBig] = useState(false)
  const drawing = useRef<Stroke | null>(null)

  const background = paper ? image : null
  const painted = useRef<{ strokes: Stroke[]; background: HTMLImageElement | null } | null>(null)

  useLayoutEffect(() => {
    const c = canvas.current
    const live = liveInk.current
    const layer = preview.current
    const drawingInk = live?.getContext('2d')
    const ink = c?.getContext('2d')
    const tip = layer?.getContext('2d')
    if (!c || !live || !layer || !ink || !drawingInk || !tip) return
    const redraw = () => {
      const w = Math.round(c.clientWidth * devicePixelRatio)
      const h = Math.round(c.clientHeight * devicePixelRatio)
      if (c.width !== w || c.height !== h) {
        c.width = live.width = layer.width = w
        c.height = live.height = layer.height = h
      } else if (painted.current?.strokes === strokes && painted.current.background === background) return
      ink.clearRect(0, 0, w, h)
      if (background) ink.drawImage(background, 0, 0, w, h)
      paint(ink, strokes, w, h, LINE * w)
      drawingInk.clearRect(0, 0, w, h)
      tip.clearRect(0, 0, w, h)
      previewBounds.current = drawing.current ? paintLive(drawingInk, tip, drawing.current, w, h, LINE * w, null, 1) : null
      painted.current = { strokes, background }
    }
    redraw()
    const observer = new ResizeObserver(redraw)
    observer.observe(c)
    return () => observer.disconnect()
  }, [background, strokes])

  function trace(stroke: Stroke) {
    const c = liveInk.current
    const ink = c?.getContext('2d')
    const tip = preview.current?.getContext('2d')
    if (c && ink && tip) previewBounds.current = paintLive(ink, tip, stroke, c.width, c.height, LINE * c.width, previewBounds.current)
  }

  useEffect(() => {
    if (!picking) return
    const open = picking === 'color' ? colors : rulings
    const outside = (event: globalThis.PointerEvent) => open.current?.contains(event.target as Node) || setPicking(null)
    addEventListener('pointerdown', outside)
    return () => removeEventListener('pointerdown', outside)
  }, [picking])

  const at = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect()
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]
  }

  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (drawing.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drawing.current = { tool, color: resolve(color), points: [at(event)] }
    trace(drawing.current)
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = drawing.current
    if (!stroke || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const [x, y] = at(event)
    if (stroke.tool === 'pen') {
      const [px, py] = stroke.points[stroke.points.length - 1]
      stroke.points.push([px + (x - px) * SMOOTHING, py + (y - py) * SMOOTHING])
    } else stroke.points[1] = [x, y]
    trace(stroke)
  }

  function up(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = drawing.current
    const layer = event.currentTarget
    if (!stroke || !layer.hasPointerCapture(event.pointerId)) return
    drawing.current = null
    const save = stroke.tool === 'pen' || stroke.points.length > 1
    const bounds = previewBounds.current
    if (bounds) layer.getContext('2d')?.clearRect(...bounds)
    previewBounds.current = null
    liveInk.current?.getContext('2d')?.clearRect(0, 0, layer.width, layer.height)
    if (!save) return
    const ink = canvas.current?.getContext('2d')
    if (ink) paint(ink, [stroke], layer.width, layer.height, LINE * layer.width)
    const next = [...strokes, stroke]
    painted.current = { strokes: next, background }
    setStrokes(next)
    setUndone([])
  }

  function clear() {
    setPaper(null)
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
    if (!c || (paper && !image)) return
    if (paper && !strokes.length) {
      attach(paper)
      dismiss()
      return
    }
    const out = document.createElement('canvas')
    out.width = DRAWING_WIDTH
    out.height = Math.round((DRAWING_WIDTH * c.clientHeight) / c.clientWidth)
    const context = out.getContext('2d')
    if (!context) return
    paintImage(context, strokes, out.width, out.height, LINE * out.width, paper ? image : null)
    const encoded = out.toDataURL('image/webp', 0.7)
    if (encoded.length > DRAWING_MAX) return setTooBig(true)
    attach(encoded)
    dismiss()
  }

  return (
    <Dialog
      {...props}
      className={styles.dialog}
      labelledBy="drawing-title"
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
          <h2 id="drawing-title">{t.title}</h2>
          <IconButton shape="close" label={t.close} onClick={dismiss}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </IconButton>
        </header>
        <div className={styles.tools}>
          <fieldset className={styles.group} aria-label={t.tool}>
            {TOOLS.map((item) => (
              <button
                key={item.tool}
                type="button"
                aria-pressed={tool === item.tool}
                aria-label={t.tools[item.tool]}
                title={t.tools[item.tool]}
                className={styles.tool}
                onClick={() => setTool(item.tool)}
              >
                <Icon name={item.icon} />
              </button>
            ))}
          </fieldset>
          <div className={styles.pickers}>
            <div className={styles.colors} ref={rulings}>
              <button
                ref={rulingButton}
                type="button"
                className={styles.tool}
                aria-label={`${t.ruling}: ${t.rulings[ruling]}`}
                aria-expanded={picking === 'ruling'}
                aria-controls="drawing-rulings"
                onClick={() => setPicking(picking === 'ruling' ? null : 'ruling')}
              >
                <span className={`${styles.swatch} ${styles.page} ${styles.lines}`} data-ruling={ruling} />
              </button>
              {picking === 'ruling' && (
                <fieldset id="drawing-rulings" className={styles.palette} aria-label={t.ruling}>
                  {RULINGS.map((item) => (
                    <label key={item} className={`${styles.ruling} ${styles.lines}`} data-ruling={item} title={t.rulings[item]}>
                      <input
                        type="radio"
                        name="ruling"
                        aria-label={t.rulings[item]}
                        checked={ruling === item}
                        onChange={() => setPreferences({ ruling: item })}
                        onClick={(e) => e.detail && setPicking(null)}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter') return
                          e.preventDefault()
                          setPicking(null)
                          rulingButton.current?.focus()
                        }}
                      />
                    </label>
                  ))}
                </fieldset>
              )}
            </div>
            <div className={styles.colors} ref={colors}>
              <button
                ref={colorButton}
                type="button"
                className={styles.tool}
                aria-label={`${t.color}: ${t.inks[current.name]}`}
                aria-expanded={picking === 'color'}
                aria-controls="drawing-colors"
                onClick={() => setPicking(picking === 'color' ? null : 'color')}
              >
                <span className={styles.swatch} style={{ background: swatch(color) }} />
              </button>
              {/* A pointer click or Enter picks and closes, Enter giving focus back to the toggle; the arrow keys move through the colours with the palette open. */}
              {picking === 'color' && (
                <fieldset id="drawing-colors" className={styles.palette} aria-label={t.color}>
                  {INKS.map((ink) => (
                    <Swatch
                      key={ink.color}
                      variant="ink"
                      name="ink"
                      color={swatch(ink.color)}
                      label={t.inks[ink.name]}
                      title={t.inks[ink.name]}
                      checked={color === ink.color}
                      onChange={() => setColor(ink.color)}
                      onClick={(e) => e.detail && setPicking(null)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter') return
                        e.preventDefault()
                        setPicking(null)
                        colorButton.current?.focus()
                      }}
                    />
                  ))}
                </fieldset>
              )}
            </div>
          </div>
        </div>
        <div className={`${styles.paper} ${styles.lines}`} data-ruling={ruling}>
          <canvas ref={canvas} inert />
          <canvas ref={liveInk} inert />
          <canvas
            ref={preview}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            role="img"
            aria-label={hasDrawing ? t.yours : t.blank}
          />
        </div>
        {tooBig && (
          <p className="muted small" role="status">
            {t.tooBig}
          </p>
        )}
        <div className={styles.actions}>
          <Button variant="quiet" disabled={!hasDrawing} onClick={clear}>
            {t.clear}
          </Button>
          <IconButton shape="round" label={t.undo} title={t.undo} disabled={!strokes.length} onClick={undo}>
            <Icon name="undo" />
          </IconButton>
          <IconButton shape="round" label={t.redo} title={t.redo} disabled={!undone.length} onClick={redo}>
            <Icon name="redo" />
          </IconButton>
          <Button variant="primary" disabled={!hasDrawing || Boolean(paper && !image)} onClick={done}>
            {t.attach}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

const trimmed = new Map<string, string>()

/** A drawing kept with a message, shown cut to its strokes on its own paper. */
export function DrawingImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [shown, setShown] = useState(() => trimmed.get(src))
  useEffect(() => {
    if (trimmed.has(src)) return setShown(trimmed.get(src))
    let live = true
    trim(src)
      .catch(() => src)
      .then((cut) => {
        trimmed.set(src, cut)
        if (live) setShown(cut)
      })
    return () => {
      live = false
    }
  }, [src])
  // biome-ignore lint/performance/noImgElement: a data URL drawn in the browser, not an asset next/image could optimise
  return <img className={className} src={shown ?? src} alt={alt} style={{ background: PAPER, visibility: shown ? undefined : 'hidden' }} />
}
