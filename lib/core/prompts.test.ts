import { expect, it, vi } from 'vitest'
import { ask } from './model'
import { note } from './note'
import { answer, explain, respond } from './reply'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)

const notebook = [
  { n: 1, text: 'A Lua reflete a luz do Sol.' },
  { n: 2, text: 'A Lua gira em volta da Terra.' },
]
const lesson = { notebook, added: [2], removed: false, conflict: null, kind: 'lesson' as const }

it('sends the persona, lesson and exam prompts unchanged, byte for byte', async () => {
  model.mockResolvedValue({ frases: [], fatos: [], palpite: null })
  for (const move of ['why', 'how', 'whatIf', 'connect'] as const) await respond(notebook, lesson, move, 'A Lua gira em volta da Terra.')
  await explain(notebook, 'Me explica de volta o que você sabe.')
  await answer(notebook, 'Por que a Lua brilha?')
  expect(model.mock.calls.map(([, system, prompt]) => ({ system, prompt }))).toMatchSnapshot()
})

it('sends the note prompt unchanged, byte for byte', async () => {
  model.mockReset()
  model.mockResolvedValue({ fala: 'aula', operacoes: [] })
  await note('Fases da Lua', notebook, 'A Lua gira em volta da Terra.')
  expect(model.mock.calls.map(([, system, prompt]) => ({ system, prompt }))).toMatchSnapshot()
})
