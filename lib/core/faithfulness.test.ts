import { beforeEach, expect, it, vi } from 'vitest'
import { keepSupported } from './faithfulness'
import { ask } from './model'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)
beforeEach(() => model.mockReset())

const facts = [{ n: 1, text: 'A Lua reflete a luz do Sol.' }]

it('keeps supported statements and fixed reactions, drops the rest', async () => {
  model.mockResolvedValue({ apoiadas: [true, false] })
  const kept = await keepSupported(
    [
      { text: 'Legal!', fact: null },
      { text: 'A Lua reflete a luz do Sol.', fact: 1 },
      { text: 'A Lua é feita de rocha.', fact: 1 },
      { text: 'A Lua tem crateras.', fact: null },
    ],
    facts,
    '',
  )
  expect(kept.map((l) => l.text)).toEqual(['Legal!', 'A Lua reflete a luz do Sol.'])
})

it('drops a question with an untaught word without asking the judge', async () => {
  const kept = await keepSupported(
    [
      { text: 'E a órbita?', fact: null },
      { text: 'E a luz do Sol?', fact: null },
    ],
    facts,
    '',
  )
  expect(kept.map((l) => l.text)).toEqual(['E a luz do Sol?'])
  expect(model).not.toHaveBeenCalled()
})

it('judges a question that asserts something', async () => {
  model.mockResolvedValue({ apoiadas: [false] })
  expect(await keepSupported([{ text: 'A Lua reflete a luz, né?', fact: null }], facts, '')).toEqual([])
})
