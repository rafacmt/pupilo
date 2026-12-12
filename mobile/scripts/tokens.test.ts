import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mixOklch } from '../src/theme/css'
import { declarations, generate, resolveAll, sources } from './tokens'

const decls = declarations(`
  --ink: light-dark(#1d1f27, #ececf0);
  --primary: var(--ink);
  --border: light-dark(rgb(29 31 39 / 0.08), rgb(255 255 255 / 0.1));
  --grey: color-mix(in oklch, #fff 50%, #000);
  --halo: color-mix(in oklch, var(--ink) 14%, transparent);
  --text-xs: calc(13px * var(--text-scale));
`)
const light = resolveAll(decls, 'light')
const dark = resolveAll(decls, 'dark')

describe('tokens', () => {
  it('picks the side of light-dark for the scheme, through a var chain', () => {
    expect([light.primary, dark.primary]).toEqual(['#1d1f27', '#ececf0'])
  })

  it('writes rgb with a slash as rgba', () => {
    expect(dark.border).toBe('rgba(255, 255, 255, 0.1)')
  })

  it('mixes in oklch: white and black meet at L 0.5, a colour with itself stays put', () => {
    expect(light.grey).toBe('#636363')
    expect(mixOklch('#2f5bff', '#2f5bff', 0.3)).toBe('#2f5bff')
  })

  it('mixes with transparent by keeping the colour and scaling its alpha', () => {
    expect(light.halo).toBe('rgba(29, 31, 39, 0.14)')
  })

  it('keeps the base text size', () => {
    expect(light['text-xs']).toBe('13px')
  })

  it('generated src/theme/tokens.ts from the current tokens.css', () => {
    const root = join(__dirname, '../..')
    expect(readFileSync(join(root, 'mobile/src/theme/tokens.ts'), 'utf8')).toBe(generate(...sources(root)))
  })
})
