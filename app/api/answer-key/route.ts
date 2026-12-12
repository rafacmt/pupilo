import { route } from '../input'
import { answerKey, answerKeyInput } from './action'

export const maxDuration = 60
export const POST = route(answerKeyInput, answerKey)
