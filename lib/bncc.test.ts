import { describe, expect, it } from 'vitest'
import data from '../data/bncc/ciencias.json'
import { bnccGaps, bnccFor as codes } from './bncc'

describe('the BNCC dataset', () => {
  it('holds every official science code in the covered grades, once each', () => {
    const codesFor = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}${String(i + 1).padStart(2, '0')}`)
    const ef = [14, 16, 16, 17].flatMap((count, i) => codesFor(`EF0${i + 6}CI`, count))
    const em = [7, 9, 10].flatMap((count, i) => codesFor(`EM13CNT${i + 1}`, count))
    expect(
      data.skills
        .filter((s) => s.stage === 'EF')
        .map((s) => s.code)
        .sort(),
    ).toEqual(ef)
    expect(
      data.skills
        .filter((s) => s.stage === 'EM')
        .map((s) => s.code)
        .sort(),
    ).toEqual(em)
    expect(data.skills).toHaveLength(ef.length + em.length)
  })

  it('gives every code the official shape, its year in the code, and a text', () => {
    for (const s of data.skills) {
      if (s.stage === 'EF') {
        expect(s.code).toMatch(/^EF0[6-9]CI\d{2}$/)
        expect(Number(s.code.slice(3, 4))).toBe(s.year)
      } else expect(s.code).toMatch(/^EM13CNT[1-3][01]\d$/)
      expect(s.text.length).toBeGreaterThan(40)
    }
  })

  it('names its official sources and the day it was read', () => {
    expect(data.sources).toContain('https://piracicaba.sp.gov.br/wp-content/uploads/2024/10/BNCC.pdf')
    expect(data.extracted).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('bnccFor', () => {
  it('finds the skill of a school topic, in any case and without accents', () => {
    expect(codes('Fases da Lua')).toEqual(['EF08CI12'])
    expect(codes('efeito estufa')).toEqual(['EF07CI13'])
    expect(codes('Circuitos eletricos')).toEqual(['EF08CI02'])
    expect(codes('Hereditariedade e as leis de Mendel')).toEqual(['EF09CI09'])
    expect(codes('Camada de ozônio')).toEqual(['EF07CI14'])
  })

  it('finds a skill through the team’s school terms when the official text does not name the topic', () => {
    expect(codes('Fotossíntese')).toEqual(['EM13CNT203'])
    expect(codes('Biomas brasileiros')).toEqual(['EF07CI07'])
  })

  it('tags an exam question by its own words', () => {
    expect(codes('Por que existe o inverno?')).toEqual(['EF08CI13'])
    expect(codes('Que gás a planta solta durante a fotossíntese?')).toEqual(['EM13CNT203'])
  })

  it('gives no code to a topic outside the dataset, or to one word shared by a single word of a longer topic', () => {
    expect(codes('Juros compostos')).toEqual([])
    expect(codes('Revolução Francesa')).toEqual([])
    expect(codes('')).toEqual([])
  })

  it('returns at most the number asked, best first', () => {
    expect(codes('Sistema Solar', 1)).toEqual(['EF09CI14'])
  })
})

describe('bnccGaps', () => {
  it('lists each skill behind the missed questions once', () => {
    const gaps = bnccGaps(['Que gás a planta pega do ar durante a fotossíntese?', 'Que gás a planta solta durante a fotossíntese?', 'O que é um eclipse?'])
    expect(gaps).toEqual(['EM13CNT203', 'EF08CI12'])
  })

  it('is empty when no missed question matches', () => {
    expect(bnccGaps(['Quanto rende R$ 100 a 1% ao mês?'])).toEqual([])
  })
})
