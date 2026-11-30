'use client'

import { type PointerEvent, type SyntheticEvent, useEffect, useRef } from 'react'
import { reducedMotion } from '../../lib/preferences'

/**
 * A native modal dialog that opens when it mounts and plays its exit before it closes. Spread `props` on the
 * `dialog` and call `dismiss` from its close button: Escape and a click outside do the same. `close` runs once
 * the dialog is closed, which is when the caller may unmount it.
 */
export function useDialog(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])

  function dismiss() {
    const dialog = ref.current
    if (!dialog || 'closing' in dialog.dataset) return
    if (reducedMotion()) return dialog.close()
    dialog.dataset.closing = ''
    const done = (event: AnimationEvent) => {
      if (event.target !== dialog) return
      dialog.removeEventListener('animationend', done)
      dialog.close()
    }
    dialog.addEventListener('animationend', done)
  }

  return {
    ref,
    dismiss,
    props: {
      ref,
      onClose: close,
      onCancel: (event: SyntheticEvent) => {
        event.preventDefault()
        dismiss()
      },
      onPointerDown: (event: PointerEvent) => {
        const box = ref.current?.getBoundingClientRect()
        if (!box || event.target !== ref.current) return
        const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
        if (!inside) dismiss()
      },
    },
  }
}
