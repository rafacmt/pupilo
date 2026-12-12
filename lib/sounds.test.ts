import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULTS, parsePreferences } from './preferences'
import { play, SOUNDS, soundsAllowed } from './sounds'

describe('sounds', () => {
  it('play only with the preference on, the pupil not muted and motion not reduced', () => {
    expect(soundsAllowed(true, false, false)).toBe(true)
    expect(soundsAllowed(false, false, false)).toBe(false)
    expect(soundsAllowed(true, true, false)).toBe(false)
    expect(soundsAllowed(true, false, true)).toBe(false)
  })

  it('are on by default and keep a stored choice', () => {
    expect(DEFAULTS.sounds).toBe(true)
    expect(parsePreferences('{"sounds":false}').sounds).toBe(false)
    expect(parsePreferences('{"sounds":"no"}').sounds).toBe(true)
  })

  it('take only the moment, so a noted fact cannot sound different by what it says', () => {
    expect(play.length).toBe(1)
  })

  it('are short and audible', () => {
    for (const { notes } of Object.values(SOUNDS)) {
      expect(notes.length).toBeGreaterThan(0)
      for (const [hz, at, length] of notes) {
        expect(hz).toBeGreaterThan(200)
        expect(hz).toBeLessThan(4000)
        expect(at + length).toBeLessThanOrEqual(1.2)
      }
    }
  })

  it('stay silent where there is no browser', () => {
    expect(() => play('noted')).not.toThrow()
  })
})

describe('play', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  /** A fresh copy of the module in a fake browser, the notes it starts and the presses it listens to. */
  async function browser(stored: object, { reduce = false, state = 'running' } = {}) {
    const started: number[] = []
    const listeners: Record<string, () => void> = {}
    let resumed = 0
    const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }
    class FakeContext {
      state = state
      currentTime = 0
      destination = {}
      resume = async () => {
        resumed++
      }
      createGain = () => ({ gain: param, connect: (to: unknown) => to })
      createOscillator = () => ({
        type: '',
        frequency: { value: 0 },
        connect: (to: unknown) => to,
        start() {
          started.push(this.frequency.value)
        },
        stop() {},
      })
    }
    vi.stubGlobal('window', { AudioContext: FakeContext })
    vi.stubGlobal('AudioContext', FakeContext)
    vi.stubGlobal('addEventListener', (type: string, listener: () => void) => {
      listeners[type] = listener
    })
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(stored) })
    vi.stubGlobal('navigator', { language: 'pt-BR' })
    vi.stubGlobal('document', { documentElement: { dataset: reduce ? { motion: 'reduce' } : {} } })
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const sounds = await import('./sounds')
    return { sounds, started, listeners, resumed: () => resumed }
  }

  it('plays each note of the moment when sounds are on', async () => {
    const { sounds, started } = await browser({})
    sounds.play('right')
    expect(started).toEqual(SOUNDS.right.notes.map(([hz]) => hz))
  })

  it('plays nothing when the user turned sounds off, muted the pupil or reduced motion', async () => {
    const off = await browser({ sounds: false })
    off.sounds.play('diploma')
    expect(off.started).toEqual([])
    vi.resetModules()
    const mute = await browser({})
    mute.sounds.muteSounds(true)
    mute.sounds.play('noted')
    expect(mute.started).toEqual([])
    vi.resetModules()
    const still = await browser({}, { reduce: true })
    still.sounds.play('earned')
    expect(still.started).toEqual([])
  })

  it('wakes the audio on a press and drops a sound that comes before it is awake', async () => {
    const { sounds, started, listeners, resumed } = await browser({}, { state: 'suspended' })
    listeners.pointerdown()
    expect(resumed()).toBe(1)
    sounds.play('noted')
    expect(started).toEqual([])
  })
})
