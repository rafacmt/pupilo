import { z } from 'zod'
import { note } from '../../../lib/core/note'
import { line, notebook, route, topic } from '../input'

export const maxDuration = 60

/**
 * Notes what the user says a new pupil already knows, with the same note step as a lesson. The facts are the
 * user's own words, marked `prior` so the notebook can show them apart.
 */
export const POST = route(z.object({ topic, text: line(1000).trim().min(1) }), async ({ topic, text }) => {
  const { notebook: facts } = await note(topic, [], text)
  const prior = facts.map((f) => ({ ...f, prior: true as const }))
  return { notebook: notebook.safeParse(prior).success ? prior : [] }
})
