'use client'

import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { DRAWING_MAX, DRAWING_WIDTH, paint, type Stroke } from '../../lib/drawing'
import { useDialog } from '../dialog/useDialog'
import styles from './Drawing.module.css'

// The drawing is kept as an image and shown in either theme, so its paper and ink stay fixed instead of following the page tokens.
const PAPER = '#fff'
const INK = '#1c1c1c'
const LINE = 0.008

/** A sheet to draw on with a finger, a pen or a mouse. "Anexar" hands the drawing to the message as a small WebP. */
export function Drawing({ attach, close }: { attach: (drawing: string) => void; close: () => void }) {
  const { dismiss, props } = useDialog(close)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [strokes, setStrokes] = useState<Stroke[]>([])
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
    context.strokeStyle = INK
    paint(context, all, c.width, c.height, LINE * c.width)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw reads only the canvas ref and the strokes it is given
  useEffect(() => redraw(strokes), [strokes])

  const at = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const box = event.currentTarget.getBoundingClientRect()
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]
  }

  function down(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drawing.current = [at(event)]
    redraw([...strokes, drawing.current])
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return
    drawing.current.push(at(event))
    redraw([...strokes, drawing.current])
  }

  function up() {
    if (!drawing.current) return
    setStrokes([...strokes, drawing.current])
    drawing.current = null
  }

  function done() {
    const out = document.createElement('canvas')
    out.width = DRAWING_WIDTH
    out.height = (DRAWING_WIDTH * 3) / 4
    const context = out.getContext('2d')
    if (!context) return
    context.fillStyle = PAPER
    context.fillRect(0, 0, out.width, out.height)
    context.strokeStyle = INK
    paint(context, strokes, out.width, out.height, LINE * out.width)
    const image = out.toDataURL('image/webp', 0.7)
    if (image.length > DRAWING_MAX) return setTooBig(true)
    attach(image)
    dismiss()
  }

  return (
    <dialog {...props} className={styles.dialog} aria-labelledby="drawing-title">
      <div className={styles.sheet}>
        <header>
          <div>
            <h2 id="drawing-title">Desenhar</h2>
            <p className="muted small">O desenho fica na conversa. O pupilo aprende só com o que você escrever ou falar.</p>
          </div>
          <button type="button" className="close" aria-label="Fechar" onClick={dismiss}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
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
          <button type="button" className="quiet" disabled={!strokes.length} onClick={() => setStrokes(strokes.slice(0, -1))}>
            Desfazer
          </button>
          <button type="button" className="quiet" disabled={!strokes.length} onClick={() => setStrokes([])}>
            Limpar
          </button>
          <button type="button" className="primary" disabled={!strokes.length} onClick={done}>
            Anexar
          </button>
        </div>
      </div>
    </dialog>
  )
}
