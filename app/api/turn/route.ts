import { streamed } from '../input'
import { turn, turnInput } from './action'

export const maxDuration = 60
export const POST = streamed(turnInput, turn)
