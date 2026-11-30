import { AsyncLocalStorage } from 'node:async_hooks'
import type { Fact } from './notebook'

/**
 * A stage of the pipeline that has just finished. Steps are reported only when the work is done, so a trail
 * on screen never shows progress that did not happen. None says whether what the user taught is true.
 */
export type Step =
  | { kind: 'asked'; examiner: string; question: string }
  | { kind: 'noted'; added: number[]; removed: boolean; conflict: boolean; notebook: Fact[] }
  | { kind: 'looked'; facts: number[] }
  | { kind: 'premises'; facts: number[] }
  | { kind: 'calculated' }
  | { kind: 'concluded'; found: boolean }
  | { kind: 'checked' }
  | { kind: 'wrote'; asking: boolean }

const listeners = new AsyncLocalStorage<(step: Step) => void>()

/** Reports a finished step to whoever is listening; a no-op outside `withSteps`. */
export const report = (step: Step) => listeners.getStore()?.(step)

/** Runs `work` and hands every step it reports to `listener`. */
export const withSteps = <T>(listener: (step: Step) => void, work: () => Promise<T>) => listeners.run(listener, work)
