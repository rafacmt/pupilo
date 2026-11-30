import { expect, it } from 'vitest'
import { DONT_KNOW } from '../../lib/core/lines'
import { examAnswer } from './useExam'

it('drops the request for an explanation from "não sei" in the exam', () => {
  expect(examAnswer(DONT_KNOW)).toBe('Isso eu ainda não sei.')
  expect(examAnswer('A Lua reflete a luz do Sol.')).toBe('A Lua reflete a luz do Sol.')
})
