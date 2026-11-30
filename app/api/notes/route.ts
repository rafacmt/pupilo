import { z } from 'zod'
import { note } from '../../../lib/core/note'
import { line, locale, notebook, route, topic } from '../input'

export const maxDuration = 60

/** Notes the first message of a new pupil, with the same note step as a lesson. */
export const POST = route(z.object({ topic, text: line(1000).trim().min(1), locale }), async ({ topic, text, locale }) => {
  const { notebook: facts } = await note(topic, [], text, locale)
  return { notebook: notebook.safeParse(facts).success ? facts : [] }
})
