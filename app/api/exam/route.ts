import { streamed } from '../input'
import { exam, examInput } from './action'

export const maxDuration = 60
export const POST = streamed(examInput, exam)
