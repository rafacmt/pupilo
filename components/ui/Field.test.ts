import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'

const render = (props: Parameters<typeof Field>[0]) => renderToStaticMarkup(createElement(Field, props))

describe('Field', () => {
  it('ties the label to the control', () => {
    const html = render({ label: 'Nome', id: 'name' })
    expect(html).toContain('<label for="name">Nome</label>')
    expect(html).toContain('<input id="name"')
    expect(html).not.toContain('aria-invalid')
    expect(html).not.toContain('aria-describedby')
  })

  it('keeps the caller’s description and adds the hint and the error', () => {
    const html = render({ label: 'Nome', id: 'name', 'aria-describedby': 'other', hint: 'Fica só aqui', error: 'Escreva um nome' })
    expect(html).toContain('aria-describedby="other name-hint name-error"')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('<span id="name-error" class="small">Escreva um nome</span>')
  })

  it('renders a textarea when multiline', () => {
    expect(render({ label: 'Nome', id: 'name', multiline: true, rows: 3 })).toContain('<textarea rows="3" id="name"')
  })
})
