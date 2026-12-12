import { expect, it } from 'vitest'
import { classLink, readClassLink } from './link'

const sealed = 'a'.repeat(40)

it('carries the sealed exam and the topic in the fragment, and reads them back', () => {
  const link = classLink('https://pupilo.example', sealed, 'Juros compostos')
  expect(link).toBe(`https://pupilo.example/class#prova=${sealed}&assunto=Juros%20compostos`)
  expect(readClassLink(new URL(link).hash)).toEqual({ sealed, topic: 'Juros compostos' })
})

it('reads nothing from a fragment that is not a class link', () => {
  expect(readClassLink('')).toBeNull()
  expect(readClassLink(`#prova=${sealed}`)).toBeNull()
  expect(readClassLink('#prova=curto&assunto=Lua')).toBeNull()
  expect(readClassLink(`#prova=${sealed}<script>&assunto=Lua`)).toBeNull()
  expect(readClassLink(`#prova=${sealed}&assunto=${'x'.repeat(81)}`)).toBeNull()
})
