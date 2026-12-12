import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IconButton } from './IconButton'

// While the migration runs, the primitive must render the same markup as the raw element it replaces.
describe('IconButton', () => {
  it('renders the raw icon button with type="button" and its label as the accessible name', () => {
    expect(renderToStaticMarkup(createElement(IconButton, { label: 'Fechar' }))).toBe('<button type="button" class="icon" aria-label="Fechar"></button>')
  })

  it('puts the shape before the caller’s class and passes native props through', () => {
    expect(renderToStaticMarkup(createElement(IconButton, { label: 'Close', shape: 'close', className: 'x', lang: 'en' }))).toBe(
      '<button type="button" class="close x" aria-label="Close" lang="en"></button>',
    )
  })
})
