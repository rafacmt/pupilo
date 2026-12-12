import { type Expression, REACTIONS } from '@pupilo/components/pupil/reactions'
import type { PupilEvent } from '@pupilo/lib/core/events'

/** One moment of the character: when it starts, the face it makes and whether it hops. */
type Beat = { at: number; expression: Expression; hop: boolean }

/**
 * The beats a list of events plays, one after the other, each held as long as the web holds it, then the resting
 * face. A second failed request in a row frowns harder, as on the web.
 */
export function timeline(events: PupilEvent[], failures: number): { beats: Beat[]; failures: number } {
  const beats: Beat[] = []
  let at = 0
  for (const event of events) {
    const shown = event === 'request.failed' && failures > 0 ? 'request.failed.again' : event
    failures = event === 'request.failed' ? failures + 1 : 0
    const reaction = REACTIONS[shown]
    beats.push({ at, expression: reaction.expression, hop: Boolean(reaction.hop) })
    at += reaction.hold ?? 0
  }
  const last = events.at(-1)
  if (last && REACTIONS[last].hold) beats.push({ at, expression: REACTIONS.rest.expression, hop: false })
  return { beats, failures }
}
