import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { EXAMPLES } from '../../lib/examples'
import { Composer } from './Composer'

type Props = Parameters<typeof Composer>[0]
const noop = () => {}
const voice: Props['voice'] = {
  canListen: false,
  canSpeak: false,
  on: false,
  listening: false,
  hearing: false,
  muted: false,
  stopped: null,
  speaking: false,
  listen: async () => {},
  speak: noop,
  toggleMute: noop,
  toggleOn: noop,
}

const render = (length: number, overrides: Partial<Props> = {}) =>
  renderToStaticMarkup(
    createElement(Composer, {
      pupil: EXAMPLES.pt[0],
      save: noop,
      send: noop,
      input: { current: null },
      before: { current: '' },
      voice,
      draft: 'a'.repeat(length),
      setDraft: noop,
      pasted: 0,
      setPasted: noop,
      setSpokenDraft: noop,
      setWriting: noop,
      drawing: null,
      setDrawing: noop,
      drawingQuestion: null,
      canDraw: false,
      openDrawing: noop,
      examRunning: false,
      busy: false,
      doubtOpen: false,
      introduced: true,
      keyboard: false,
      speaking: false,
      preparing: false,
      closedBook: false,
      headOnly: false,
      ...overrides,
    }),
  )

it.each([
  [449, 'Ele só aprende o que você explicar.'],
  [450, '450 de 500 caracteres'],
  [499, '499 de 500 caracteres'],
  [500, 'Chegou a 500 caracteres. Envie e continue na próxima mensagem.'],
])('shows the expected hint at %i characters', (length, hint) => {
  expect(render(length)).toContain(hint)
})

it('prioritizes exam preparation and microphone status over the message limit', () => {
  const stopped = 'O microfone parou.'
  const full = 'Chegou a 500 caracteres.'
  const mic = render(500, { voice: { ...voice, stopped } })
  expect(mic).toContain(stopped)
  expect(mic).not.toContain(full)
  const preparing = render(500, { voice: { ...voice, stopped }, preparing: true })
  expect(preparing).toContain('Preparando a prova…')
  expect(preparing).not.toContain(stopped)
})
