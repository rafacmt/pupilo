import { PREFERENCES_KEY, parsePreferences, reducedMotion } from './preferences'

/**
 * The moments that have a sound. `noted` is the same for every fact the pupil notes, whatever the fact says, so a sound
 * never tells whether something the user taught is true; `right` and `wrong` are the pupil's own answers in an exam.
 */
export type Sound = 'noted' | 'right' | 'wrong' | 'earned' | 'diploma'

/** A note: its pitch in hertz, when it starts and how long it rings, in seconds. */
type Note = [hz: number, at: number, length: number]

/** Each sound as a few short notes, synthesised in the browser: no audio file, no sample. */
export const SOUNDS: Record<Sound, { wave: OscillatorType; notes: Note[] }> = {
  // Two soft ticks, a pencil mark.
  noted: {
    wave: 'sine',
    notes: [
      [1046.5, 0, 0.06],
      [1568, 0.05, 0.08],
    ],
  },
  // Up a major third and a fifth, C5 E5 G5.
  right: {
    wave: 'triangle',
    notes: [
      [523.25, 0, 0.12],
      [659.25, 0.08, 0.12],
      [783.99, 0.16, 0.22],
    ],
  },
  // Down a minor third, G4 E4, low and short.
  wrong: {
    wave: 'triangle',
    notes: [
      [392, 0, 0.14],
      [329.63, 0.12, 0.24],
    ],
  },
  // A rising sparkle, G5 C6 E6 G6.
  earned: {
    wave: 'sine',
    notes: [
      [783.99, 0, 0.1],
      [1046.5, 0.07, 0.1],
      [1318.51, 0.14, 0.1],
      [1567.98, 0.21, 0.3],
    ],
  },
  // The C major arpeggio, then the chord held.
  diploma: {
    wave: 'triangle',
    notes: [
      [523.25, 0, 0.16],
      [659.25, 0.14, 0.16],
      [783.99, 0.28, 0.16],
      [1046.5, 0.42, 0.7],
      [659.25, 0.42, 0.7],
      [783.99, 0.42, 0.7],
    ],
  },
}

const VOLUME = 0.08

/** Whether sounds play: the "Som" preference is on, the lesson's pupil is not muted for this visit, and the user did not ask for reduced motion. */
export const soundsAllowed = (on: boolean, muted: boolean, reduced: boolean) => on && !muted && !reduced

let context: AudioContext | null = null
let muted = false

/** Silences the sounds for this visit while the lesson's mute button is pressed. */
export const muteSounds = (mute: boolean) => {
  muted = mute
}

const allowed = () => soundsAllowed(parsePreferences(localStorage.getItem(PREFERENCES_KEY), navigator.language).sounds, muted, reducedMotion())

// Browsers start audio only from a press or a key, so the audio wakes on each one, ready for a sound that comes after a request.
if (typeof window !== 'undefined' && window.AudioContext) {
  const wake = () => {
    try {
      if (!allowed()) return
      context ??= new AudioContext()
      if (context.state !== 'running') void context.resume()
    } catch {}
  }
  addEventListener('pointerdown', wake, true)
  addEventListener('keydown', wake, true)
}

/** Plays `sound` now, if this browser can, the audio was woken by the user, and the preferences allow it. It never throws. */
export function play(sound: Sound) {
  try {
    if (typeof window === 'undefined' || !window.AudioContext || !allowed()) return
    context ??= new AudioContext()
    // A sound held until the audio wakes would play late, out of its moment, so it is dropped.
    if (context.state !== 'running') return void context.resume()
    const { wave, notes } = SOUNDS[sound]
    const start = context.currentTime + 0.01
    for (const [hz, at, length] of notes) {
      const tone = context.createOscillator()
      const gain = context.createGain()
      tone.type = wave
      tone.frequency.value = hz
      gain.gain.setValueAtTime(0.0001, start + at)
      gain.gain.exponentialRampToValueAtTime(VOLUME, start + at + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + length)
      tone.connect(gain).connect(context.destination)
      tone.start(start + at)
      tone.stop(start + at + length + 0.02)
    }
  } catch {}
}
