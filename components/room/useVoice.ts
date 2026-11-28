'use client'

import { useEffect, useRef, useState } from 'react'

type Recognition = {
  lang: string
  interimResults: boolean
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type Recognizer = new () => Recognition

const MUTED = 'pupilo.muted'

const recognizer = () => {
  const w = window as unknown as { SpeechRecognition?: Recognizer; webkitSpeechRecognition?: Recognizer }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** A Brazilian Portuguese voice that runs on this device. Remote voices are never used, so the pupil's words stay here. */
const localVoice = () =>
  speechSynthesis.getVoices().find((v) => v.localService && v.lang.replace('_', '-') === 'pt-BR') ??
  speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith('pt'))

/**
 * Dictation into the message field with the browser's speech recognition in pt-BR, and the pupil's replies read
 * aloud with a local voice. Each part is off where the browser lacks it. The mute choice is kept in this browser.
 */
export function useVoice(onText: (text: string) => void) {
  const [canListen, setCanListen] = useState(false)
  const [canSpeak, setCanSpeak] = useState(false)
  const [listening, setListening] = useState(false)
  const [muted, setMuted] = useState(false)
  const recognition = useRef<Recognition | null>(null)

  useEffect(() => {
    setCanListen(Boolean(recognizer()))
    try {
      setMuted(localStorage.getItem(MUTED) === '1')
    } catch {}
    if (!('speechSynthesis' in window)) return
    const check = () => setCanSpeak(Boolean(localVoice()))
    check()
    speechSynthesis.addEventListener('voiceschanged', check)
    return () => {
      speechSynthesis.removeEventListener('voiceschanged', check)
      speechSynthesis.cancel()
      recognition.current?.stop()
    }
  }, [])

  function listen() {
    if (recognition.current) return recognition.current.stop()
    const Make = recognizer()
    if (!Make) return
    const r = new Make()
    r.lang = 'pt-BR'
    r.interimResults = true
    r.onresult = (event) => onText(Array.from(event.results, (result) => result[0]?.transcript ?? '').join(''))
    r.onend = () => {
      recognition.current = null
      setListening(false)
    }
    recognition.current = r
    speechSynthesis?.cancel()
    r.start()
    setListening(true)
  }

  function speak(text: string) {
    const voice = canSpeak && !muted ? localVoice() : undefined
    if (!voice || !text) return
    const line = new SpeechSynthesisUtterance(text)
    line.voice = voice
    line.lang = voice.lang
    speechSynthesis.cancel()
    speechSynthesis.speak(line)
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    if (next) speechSynthesis.cancel()
    try {
      localStorage.setItem(MUTED, next ? '1' : '0')
    } catch {}
  }

  return { canListen, canSpeak, listening, muted, listen, speak, toggleMute }
}
