import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Button, ButtonLink } from './Button'

// While the migration runs, the primitive must render the same markup as the raw element it replaces.
describe('Button', () => {
  it('renders the raw button with its global class and type="button"', () => {
    expect(renderToStaticMarkup(createElement(Button, { variant: 'quiet', 'aria-label': 'Exportar pupilo' }, 'Exportar'))).toBe(
      '<button type="button" class="quiet" aria-label="Exportar pupilo">Exportar</button>',
    )
  })

  it('keeps a submit type and puts the variant before the caller’s class', () => {
    expect(renderToStaticMarkup(createElement(Button, { variant: 'primary', type: 'submit', className: 'x' }, 'Ok'))).toBe(
      '<button type="submit" class="primary x">Ok</button>',
    )
  })

  it('renders the link with its global class', () => {
    expect(renderToStaticMarkup(createElement(ButtonLink, { variant: 'primary', className: 'x', href: '/app' }, 'Ir'))).toBe(
      '<a class="primary x" href="/app">Ir</a>',
    )
  })
})
