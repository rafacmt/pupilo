'use client'

import { useEffect, useRef, useState } from 'react'

type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type Recognizer = new () => Recognition

const MUTED = 'pupilo.muted'

/** Why dictation stopped, by the browser's error code. A stop the user asked for ("aborted") says nothing. */
const STOPPED: Record<string, string> = {
  'no-speech': 'Não ouvi nada. Toque no microfone e fale de novo.',
  'not-allowed': 'O navegador bloqueou o microfone. Libere o acesso nas permissões do site.',
  'service-not-allowed': 'O navegador bloqueou o microfone. Libere o acesso nas permissões do site.',
  'audio-capture': 'Não encontrei um microfone neste aparelho.',
  network: 'O reconhecimento de fala do navegador precisa de internet. Tente de novo.',
}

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
 * `stopped` says why dictation ended on its own, until the next try or the next words heard.
 */
export function useVoice(onText: (text: string) => void) {
  const [canListen, setCanListen] = useState(false)
  const [canSpeak, setCanSpeak] = useState(false)
  const [listening, setListening] = useState(false)
  const [muted, setMuted] = useState(true)
  const [stopped, setStopped] = useState<string | null>(null)
  const recognition = useRef<Recognition | null>(null)

  useEffect(() => {
    setCanListen(Boolean(recognizer()))
    try {
      setMuted(localStorage.getItem(MUTED) !== '0')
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
    r.continuous = true
    r.interimResults = true
    r.onresult = (event) => {
      setStopped(null)
      onText(Array.from(event.results, (result) => result[0]?.transcript ?? '').join(''))
    }
    r.onerror = (event) => {
      if (event.error !== 'aborted') setStopped(STOPPED[event.error] ?? 'O microfone parou. Toque nele para falar de novo.')
    }
    r.onend = () => {
      recognition.current = null
      setListening(false)
    }
    recognition.current = r
    setStopped(null)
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

  return { canListen, canSpeak, listening, muted, stopped, listen, speak, toggleMute }
}
