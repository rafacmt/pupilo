import type { PupilEvent } from '@pupilo/lib/core/events'
import * as Haptics from 'expo-haptics'

/** A touch for a press: light for a button, a tick for a choice, a success for something done. */
export function haptic(kind: 'light' | 'selection' | 'success' = 'light') {
  if (kind === 'selection') Haptics.selectionAsync()
  else if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
}

/**
 * A touch on the device for the events the pupil reacts to; only a noted fact has one so far. It says the fact was
 * noted, never whether it is right: a wrong fact gets the same touch.
 */
export function feel(events: PupilEvent[]) {
  if (events.includes('fact.added')) haptic('success')
}
