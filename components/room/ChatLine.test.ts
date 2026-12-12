import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { ChatLine } from './ChatLine'

it.each([
  ['Anotado no caderno · fato 1', 'facts'],
  ['Anotado no caderno · palpite 2', 'guesses'],
  ['Noted in the notebook · guess 2, fact 3', 'facts'],
  ['Noted in the notebook · guess 2', 'guesses'],
])('uses the notebook section color for %s', (text, section) => {
  const html = renderToStaticMarkup(
    createElement(ChatLine, {
      message: { from: 'noted', text },
      tail: false,
      at: 2,
      box: undefined,
      referenced: null,
      pupilName: 'Centavo',
      setFresh: () => {},
      setReading: () => {},
    }),
  )
  expect(html).toContain('data-tone="ink"')
  expect(html).toContain(`var(--section-${section})`)
  expect(html).toContain('aria-haspopup="dialog"')
})
