import { describe, expect, it } from 'vitest'
import { inLocale, localeOf } from './locale'

describe('localeOf', () => {
  it('gives Portuguese for any pt variant and English for the rest', () => {
    expect(localeOf('pt-BR')).toBe('pt')
    expect(localeOf('pt-PT')).toBe('pt')
    expect(localeOf('PT')).toBe('pt')
    expect(localeOf('en-US')).toBe('en')
    expect(localeOf('es')).toBe('en')
    expect(localeOf(undefined)).toBe('en')
  })
})

describe('inLocale', () => {
  it('leaves a Portuguese prompt as written and tells the model to write English otherwise', () => {
    expect(inLocale('Regras.', 'pt')).toBe('Regras.')
    expect(inLocale('Regras.', 'en')).toMatch(/^Regras\.\n\nIdioma: o professor fala inglês/)
  })
})
