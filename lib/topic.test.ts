import { describe, expect, it } from 'vitest'
import { isObscene } from './topic'

describe('isObscene', () => {
  it('finds a listed word in any case, with or without accents, inside a phrase', () => {
    expect(isObscene('Pornografia')).toBe(true)
    expect(isObscene('PORNÔ')).toBe(true)
    expect(isObscene('história da putaria no Brasil')).toBe(true)
    expect(isObscene('tesão')).toBe(true)
  })

  it('matches whole words only', () => {
    expect(isObscene('Computação')).toBe(false)
    expect(isObscene('Disputas territoriais')).toBe(false)
    expect(isObscene('Reputação das marcas')).toBe(false)
  })

  it('lets school subjects about the body and sex through', () => {
    expect(isObscene('Reprodução sexuada')).toBe(false)
    expect(isObscene('Sistema reprodutor: pênis e vagina')).toBe(false)
    expect(isObscene('Educação sexual')).toBe(false)
  })

  it('refuses a word with an everyday sense only when it is the whole topic', () => {
    expect(isObscene('rola')).toBe(true)
    expect(isObscene('Besouro rola-bosta')).toBe(false)
    expect(isObscene('O pinto e a galinha')).toBe(false)
  })

  it('refuses common English obscene words, and an ambiguous one only alone', () => {
    expect(isObscene('Fucking history')).toBe(true)
    expect(isObscene('Pornography')).toBe(true)
    expect(isObscene('dick')).toBe(true)
    expect(isObscene('Moby Dick')).toBe(false)
    expect(isObscene('Blue tits')).toBe(false)
    expect(isObscene('Sex education')).toBe(false)
  })

  it('does not read a disguised spelling', () => {
    expect(isObscene('p0rn0')).toBe(false)
  })
})
