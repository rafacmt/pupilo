import { type Known, newPupil, type PupilColor, type PupilRecord, TOPICS } from '@pupilo/lib/pupils'
import { isObscene } from '@pupilo/lib/topic'

/** What the create flow asks before the first fact. */
export type Draft = { name: string; topic: string; color: PupilColor; known: Known | null }

/** The longest name and topic the flow accepts, as on the web. */
export const NAME_MAX = 16
export const TOPIC_MAX = 80

/** Whether a topic gets the hand-written exam in its first round, by the rule the answer-key route uses. */
export const teamWrites = (topic: string) => TOPICS.some((t) => t.toLowerCase() === topic.toLowerCase().replace(/[?.!\s]+$/, ''))

/** Why the topic cannot be used: none given, or one the routes refuse. `null` when it can. */
export const topicProblem = (topic: string): 'empty' | 'refused' | null => (!topic.trim() ? 'empty' : isObscene(topic) ? 'refused' : null)

/** The new pupil, blank, from the flow's answers. */
export const pupilFrom = (draft: Draft, id: string): PupilRecord => ({
  ...newPupil(id, draft.name.trim(), draft.topic.trim(), draft.color),
  ...(draft.known && { known: draft.known }),
})
