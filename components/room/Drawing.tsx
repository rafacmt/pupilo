'use client'

import { type CSSProperties, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  corners,
  DRAWING_MAX,
  DRAWING_WIDTH,
  drawn,
  PAPER,
  type Point,
  paint,
  paintImage,
  paintLive,
  placed,
  RULINGS,
  type Ruling,
  SIZES,
  type Stroke,
  square,
  strokeWidth,
  trim,
} from '../../lib/drawing'
import { useText } from '../../lib/i18n'
import { COLORS } from '../../lib/pupils'
import { usePreferences } from '../../lib/storage'
import { useDialog } from '../dialog/useDialog'
import { Icon } from '../icons'
import type { SymbolName } from '../symbols'
import styles from './Drawing.module.css'

// The drawing is kept as an image and shown in either theme, so its paper and ink stay fixed instead of following the page tokens.
const INK = '#1c1c1c'
const LINE = 0.008
// A press that moves less than this, in CSS pixels, places a shape of SHAPE times the paper's width.
const PLACE = 4
const CORNERS = ['nw', 'ne', 'se', 'sw']
const SHAPE = 0.2
// How far each new point moves toward the pointer: lower is smoother and lags more.
const SMOOTHING = 0.5

const TOOLS: { tool: Stroke['tool']; icon: SymbolName }[] = [
  { tool: 'pen', icon: 'pencil' },
  { tool: 'eraser', icon: 'eraser' },
  { tool: 'rect', icon: 'square' },
  { tool: 'circle', icon: 'ring' },
]

// The colours round the wheel, the pupils' cover colours with red and green, read from their tokens when a stroke starts,
// then ink, grey and paper. Four to a row in the palette: two rows of colours, then the three neutrals.
const INKS: { color: string; name: string }[] = [
  { color: '--pupil-red', name: 'red' },
  ...(['orange', 'yellow'] as const).map((name) => ({ color: `--pupil-${name}`, name })),
  { color: '--ink-green', name: 'green' },
  ...(['cyan', 'blue', 'purple', 'pink'] as const).map((name) => ({ color: `--pupil-${name}`, name })),
  { color: INK, name: 'black' },
  { color: '--ink-grey', name: 'grey' },
  { color: PAPER, name: 'white' },
]

const TEXT = {
  pt: {
    tools: { pen: 'Caneta', eraser: 'Borracha', rect: 'Retângulo', circle: 'Círculo' } as Record<Stroke['tool'], string>,
    inks: {
      black: 'Preto',
      grey: 'Cinza',
      white: 'Branco',
      red: 'Vermelho',
      green: 'Verde',
      ...Object.fromEntries(COLORS.map(({ name, label }) => [name, label])),
    } as Record<string, string>,
    title: 'Desenhar',
    close: 'Fechar',
    tool: 'Ferramenta',
    size: 'Espessura',
    sizes: ['Fina', 'Média', 'Grossa', 'Muito grossa'],
    color: 'Cor',
    ruling: 'Folha',
    rulings: { plain: 'Lisa', ruled: 'Pautada', grid: 'Quadriculada', dotted: 'Pontilhada', staff: 'Pauta musical' } as Record<Ruling, string>,
    yours: 'Seu desenho',
    blank: 'Folha em branco para desenhar',
    resize: 'Redimensionar',
    tooBig: 'Este desenho ficou grande demais para guardar. Simplifique e tente de novo.',
    clear: 'Limpar',
    undo: 'Desfazer',
    redo: 'Refazer',
    attach: 'Anexar',
  },
  en: {
    tools: { pen: 'Pen', eraser: 'Eraser', rect: 'Rectangle', circle: 'Circle' },
    inks: { black: 'Black', grey: 'Grey', white: 'White', red: 'Red', green: 'Green', ...Object.fromEntries(COLORS.map(({ name, en }) => [name, en])) },
    title: 'Draw',
    close: 'Close',
    tool: 'Tool',
    size: 'Thickness',
    sizes: ['Thin', 'Medium', 'Thick', 'Extra thick'],
    color: 'Color',
    ruling: 'Paper',
    rulings: { plain: 'Plain', ruled: 'Ruled', grid: 'Grid', dotted: 'Dotted', staff: 'Music staff' },
    yours: 'Your drawing',
    blank: 'Blank sheet to draw on',
    resize: 'Resize',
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
  const hasDrawing = Boolean(paper || drawn(strokes))
  const {
    dismiss,
    props,
    ref: sheet,
  } = useDialog(() => {
    keep(strokes, paper)
    close()
  })
  const under = useRef<HTMLCanvasElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const liveInk = useRef<HTMLCanvasElement>(null)
  const preview = useRef<HTMLCanvasElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const previewBounds = useRef<ReturnType<typeof paintLive> | null>(null)
  const head = useRef<HTMLElement>(null)
  const pull = useRef<{ id: number; y: number; moved: boolean; last: number; lastAt: number; speed: number } | null>(null)
  const [undone, setUndone] = useState<Stroke[]>([])
  const [tool, setTool] = useState<Stroke['tool']>('pen')
  const [color, setColor] = useState(INK)
  const [picking, setPicking] = useState<'size' | 'color' | 'ruling' | null>(null)
  const toolbox = useRef<HTMLFieldSetElement>(null)
  const colors = useRef<HTMLDivElement>(null)
  const rulings = useRef<HTMLDivElement>(null)
  const [{ ruling, sizes }, setPreferences] = usePreferences()
  const size = sizes[tool]
  const current = INKS.find((ink) => ink.color === color) ?? INKS[8]
  const [tooBig, setTooBig] = useState(false)
  const drawing = useRef<Stroke | null>(null)
  const pressedAt = useRef<[number, number]>([0, 0])
  // The shape just drawn, with handles at its corners while it is still the last stroke; `box` follows a handle being dragged.
  const [shape, setShape] = useState<{ of: Stroke; box: Stroke } | null>(null)
  const resizing = useRef<Point | null>(null)

  const background = paper ? image : null
  const handles = shape && shape.of === strokes.at(-1) ? shape.box : null
  const painted = useRef<{ strokes: Stroke[]; background: HTMLImageElement | null } | null>(null)

  useLayoutEffect(() => {
    const b = under.current
    const c = canvas.current
    const live = liveInk.current
    const layer = preview.current
    const drawingInk = live?.getContext('2d')
    const paperInk = b?.getContext('2d')
    const ink = c?.getContext('2d')
    const tip = layer?.getContext('2d')
    if (!b || !c || !live || !layer || !paperInk || !ink || !drawingInk || !tip) return
    const redraw = () => {
      const w = Math.round(c.clientWidth * devicePixelRatio)
      const h = Math.round(c.clientHeight * devicePixelRatio)
      if (c.width !== w || c.height !== h) {
        b.width = c.width = live.width = layer.width = w
        b.height = c.height = live.height = layer.height = h
      } else if (painted.current?.strokes === strokes && painted.current.background === background) return
      // The earlier drawing sits on its own canvas under the strokes, so the eraser takes away strokes only.
      paperInk.clearRect(0, 0, w, h)
      if (background) paperInk.drawImage(background, 0, 0, w, h)
      ink.clearRect(0, 0, w, h)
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
    // The eraser works on the strokes' own canvas as it moves; the other tools draw on the live layer until released.
    const c = stroke.tool === 'eraser' ? canvas.current : liveInk.current
    const ink = c?.getContext('2d')
    const tip = preview.current?.getContext('2d')
    if (c && ink && tip) previewBounds.current = paintLive(ink, tip, stroke, c.width, c.height, LINE * c.width, previewBounds.current)
  }

  useEffect(() => {
    if (!picking) return
    const open = { size: toolbox, color: colors, ruling: rulings }[picking]
    const outside = (event: globalThis.PointerEvent) => open.current?.contains(event.target as Node) || setPicking(null)
    addEventListener('pointerdown', outside)
    return () => removeEventListener('pointerdown', outside)
  }, [picking])

  const at = (event: { clientX: number; clientY: number }): Point => {
    const box = preview.current?.getBoundingClientRect() ?? new DOMRect(0, 0, 1, 1)
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]
  }
  const aspect = () => (preview.current ? preview.current.width / preview.current.height : 4 / 3)
  const corner = (start: Point, event: PointerEvent): Point => (event.shiftKey ? square(start, at(event), aspect()) : at(event))

  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (drawing.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pressedAt.current = [event.clientX, event.clientY]
    setShape(null)
    drawing.current = { tool, color: resolve(color), points: [at(event)], size }
    trace(drawing.current)
  }

  // With a mouse, the pen and the eraser show the stroke they will draw as a circle in place of the cursor.
  function point(event: PointerEvent<HTMLCanvasElement>) {
    const el = ring.current
    const layer = event.currentTarget
    if (!el) return
    const shows = event.pointerType === 'mouse' && (tool === 'pen' || tool === 'eraser')
    el.hidden = !shows
    layer.style.cursor = shows ? 'none' : ''
    if (!shows) return
    const box = layer.getBoundingClientRect()
    const across = strokeWidth({ tool, size }, LINE * box.width)
    el.dataset.tool = tool
    el.style.width = el.style.height = `${across}px`
    el.style.transform = `translate(${event.clientX - box.left - across / 2}px, ${event.clientY - box.top - across / 2}px)`
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    point(event)
    const stroke = drawing.current
    if (!stroke || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const [x, y] = at(event)
    if (stroke.tool === 'pen' || stroke.tool === 'eraser') {
      const [px, py] = stroke.points[stroke.points.length - 1]
      stroke.points.push([px + (x - px) * SMOOTHING, py + (y - py) * SMOOTHING])
    } else stroke.points[1] = corner(stroke.points[0], event)
    trace(stroke)
  }

  // A shape is placed square and centred where it was clicked or tapped, or drawn to where it was let go; Shift squares it.
  function up(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = drawing.current
    if (!stroke || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    drawing.current = null
    if (stroke.tool === 'rect' || stroke.tool === 'circle') {
      const still = Math.hypot(event.clientX - pressedAt.current[0], event.clientY - pressedAt.current[1]) < PLACE
      stroke.points = still ? placed(stroke.points[0], SHAPE, aspect()) : [stroke.points[0], corner(stroke.points[0], event)]
    }
    settle(stroke, strokes)
  }

  /** Takes the stroke off the live layers onto the ink, after `kept`, as one step of undo. */
  function settle(stroke: Stroke, kept: Stroke[]) {
    const layer = preview.current
    if (!layer) return
    const bounds = previewBounds.current
    if (bounds) layer.getContext('2d')?.clearRect(...bounds)
    previewBounds.current = null
    liveInk.current?.getContext('2d')?.clearRect(0, 0, layer.width, layer.height)
    const ink = canvas.current?.getContext('2d')
    if (ink) paint(ink, [stroke], layer.width, layer.height, LINE * layer.width)
    const next = [...kept, stroke]
    painted.current = { strokes: next, background }
    setStrokes(next)
    setUndone([])
    setShape(stroke.tool === 'rect' || stroke.tool === 'circle' ? { of: stroke, box: stroke } : null)
  }

  // Dragging a corner resizes the shape from the corner across from it. The shape leaves the ink while it is resized
  // and comes back in place of itself, so undo takes it away whole.
  function grab(event: PointerEvent<HTMLButtonElement>, i: number) {
    const c = canvas.current
    const ink = c?.getContext('2d')
    if (!shape || !c || !ink || drawing.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    resizing.current = corners(shape.of)[(i + 2) % 4]
    ink.clearRect(0, 0, c.width, c.height)
    paint(ink, strokes.slice(0, -1), c.width, c.height, LINE * c.width)
    painted.current = null
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    const anchor = resizing.current
    if (!shape || !anchor || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const box = { ...shape.of, points: [anchor, corner(anchor, event)] }
    trace(box)
    setShape({ ...shape, box })
  }

  function drop(event: PointerEvent<HTMLButtonElement>) {
    const anchor = resizing.current
    if (!shape || !anchor || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    resizing.current = null
    settle({ ...shape.of, points: [anchor, corner(anchor, event)] }, strokes.slice(0, -1))
  }

  function clear() {
    setShape(null)
    setPaper(null)
    setStrokes([])
    setUndone([])
  }

  function undo() {
    setShape(null)
    setUndone([...undone, ...strokes.slice(-1)])
    setStrokes(strokes.slice(0, -1))
  }

  function redo() {
    setShape(null)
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
    <dialog
      {...props}
      // Escape first closes what is open on the sheet, and only then the sheet. A cancel event cannot always be held back
      // (with no click since the last one), so the key itself is.
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !(picking || handles)) return
        e.preventDefault()
        setPicking(null)
        setShape(null)
      }}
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
          <h2 id="drawing-title">{t.title}</h2>
          <button type="button" className="close" aria-label={t.close} onClick={dismiss}>
            <Icon name="close" />
          </button>
        </header>
        <div className={styles.tools}>
          <fieldset className={styles.group} aria-label={t.tool} ref={toolbox}>
            {TOOLS.map((item) => (
              <button
                key={item.tool}
                type="button"
                aria-pressed={tool === item.tool}
                aria-label={t.tools[item.tool]}
                title={t.tools[item.tool]}
                aria-expanded={tool === item.tool ? picking === 'size' : undefined}
                aria-controls={tool === item.tool ? 'drawing-sizes' : undefined}
                className={styles.tool}
                onClick={() => {
                  if (tool === item.tool) return setPicking(picking === 'size' ? null : 'size')
                  setTool(item.tool)
                  setPicking(null)
                  setShape(null)
                }}
              >
                <Icon name={item.icon} />
              </button>
            ))}
            {picking === 'size' && (
              <fieldset id="drawing-sizes" className={styles.sizes} aria-label={`${t.size}: ${t.tools[tool]}`}>
                {SIZES.map((item, i) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={size === item}
                    aria-label={t.sizes[i]}
                    title={t.sizes[i]}
                    className={styles.tool}
                    onClick={() => {
                      setPreferences({ sizes: { ...sizes, [tool]: item } })
                      setPicking(null)
                    }}
                  >
                    <span className={styles.size} style={{ '--across': `${4 + 5 * i}px` } as CSSProperties} />
                  </button>
                ))}
              </fieldset>
            )}
          </fieldset>
          <div className={styles.pickers}>
            <div className={styles.colors} ref={rulings}>
              <button
                type="button"
                className={styles.tool}
                aria-label={`${t.ruling}: ${t.rulings[ruling]}`}
                aria-expanded={picking === 'ruling'}
                aria-controls="drawing-rulings"
                onClick={() => setPicking(picking === 'ruling' ? null : 'ruling')}
              >
                <Icon name="tune" />
              </button>
              {picking === 'ruling' && (
                <fieldset id="drawing-rulings" className={styles.options} aria-label={t.ruling}>
                  {RULINGS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={ruling === item}
                      onClick={() => {
                        setPreferences({ ruling: item })
                        setPicking(null)
                      }}
                    >
                      <span className={`${styles.swatch} ${styles.page} ${styles.lines}`} data-ruling={item} />
                      {t.rulings[item]}
                      {ruling === item && <Icon name="check" />}
                    </button>
                  ))}
                </fieldset>
              )}
            </div>
            <div className={styles.colors} ref={colors}>
              <button
                type="button"
                className={`${styles.tool} ${styles.fill}`}
                style={{ '--fill': swatch(color) } as CSSProperties}
                aria-label={`${t.color}: ${t.inks[current.name]}`}
                aria-expanded={picking === 'color'}
                aria-controls="drawing-colors"
                onClick={() => setPicking(picking === 'color' ? null : 'color')}
              >
                <Icon name="palette" />
              </button>
              {picking === 'color' && (
                <fieldset id="drawing-colors" className={styles.palette} aria-label={t.color}>
                  {INKS.map((ink) => (
                    <button
                      key={ink.color}
                      type="button"
                      aria-pressed={color === ink.color}
                      aria-label={t.inks[ink.name]}
                      title={t.inks[ink.name]}
                      className={styles.swatch}
                      style={{ background: swatch(ink.color) }}
                      onClick={() => {
                        setColor(ink.color)
                        setPicking(null)
                      }}
                    />
                  ))}
                </fieldset>
              )}
            </div>
          </div>
        </div>
        <div className={`${styles.paper} ${styles.lines}`} data-ruling={ruling}>
          <canvas ref={under} inert />
          <canvas ref={canvas} inert />
          <canvas ref={liveInk} inert />
          <canvas
            ref={preview}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onPointerLeave={() => {
              if (ring.current) ring.current.hidden = true
            }}
            role="img"
            aria-label={hasDrawing ? t.yours : t.blank}
          />
          {handles &&
            corners(handles).map(([x, y], i) => (
              <button
                key={CORNERS[i]}
                type="button"
                tabIndex={-1}
                aria-label={t.resize}
                className={styles.handle}
                data-corner={CORNERS[i]}
                style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                onPointerDown={(e) => grab(e, i)}
                onPointerMove={drag}
                onPointerUp={drop}
                onPointerCancel={drop}
              />
            ))}
          <span ref={ring} className={styles.ring} style={{ '--stroke': swatch(color) } as CSSProperties} hidden aria-hidden="true" />
        </div>
        {tooBig && (
          <p className="muted small" role="status">
            {t.tooBig}
          </p>
        )}
        <div className={styles.actions}>
          <button type="button" className="quiet" disabled={!hasDrawing} onClick={clear}>
            {t.clear}
          </button>
          <button type="button" className="round" aria-label={t.undo} title={t.undo} disabled={!strokes.length} onClick={undo}>
            <Icon name="undo" />
          </button>
          <button type="button" className="round" aria-label={t.redo} title={t.redo} disabled={!undone.length} onClick={redo}>
            <Icon name="redo" />
          </button>
          <button type="button" className="primary" disabled={!hasDrawing || Boolean(paper && !image)} onClick={done}>
            {t.attach}
          </button>
        </div>
      </div>
    </dialog>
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
