'use client'

import { useEffect, useRef, useState } from 'react'

type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  onstart: (() => void) | null
  processLocally?: boolean
  start: () => void
  stop: () => void
}
type Local = { langs: string[]; processLocally: true }
type Recognizer = (new () => Recognition) & {
  available?: (options: Local) => Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>
  install?: (options: Local) => Promise<boolean>
}

// ponytail: the key keeps its old name so the choice made before this split survives; '0' means the voice is on.
const MUTED = 'pupilo.muted'

/** Why dictation stopped on its own, by the browser's error code. */
const STOPPED: Record<string, string> = {
  'no-speech': 'Não ouvi nada. Toque no microfone e fale de novo.',
  'not-allowed': 'O navegador bloqueou o microfone. Libere o acesso nas permissões do site.',
  'service-not-allowed': 'O navegador bloqueou o microfone. Libere o acesso nas permissões do site.',
  'audio-capture': 'Não encontrei um microfone neste aparelho.',
  network: 'O reconhecimento de fala deste navegador não respondeu. Digite a mensagem ou use o Chrome.',
}
const DOWNLOAD = 'Para ouvir você aqui, o navegador precisa baixar o reconhecimento de fala em português (cerca de 300 MB). Toque no microfone para baixar.'
const DOWNLOADING = 'Baixando o reconhecimento de fala. Isso acontece uma vez só.'
const NOT_DOWNLOADED = 'Não deu para baixar o reconhecimento de fala. Toque no microfone para tentar de novo.'

/** Speech recognition on this device, used when the browser's own speech service does not answer. */
const LOCAL: Local = { langs: ['pt-BR'], processLocally: true }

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
 * aloud with a local voice. Each part is off where the browser lacks it. Whether the pupil speaks at all (`on`) is the
 * preference kept in this browser; `muted` silences it for this visit only.
 * Dictation uses the browser's speech service first, the more accurate in our test; when that service does not
 * answer, it moves to recognition on this device for the rest of the visit, downloading it on a tap if needed.
 * `stopped` says why dictation ended on its own or what it waits for, until the next try or the next words heard.
 * `listening` turns off the moment the user stops, without waiting for the browser to end the session; `hearing`
 * is on only while a session has really started, so the screen does not say it listens while the engine starts.
 * `speaking` is true while a reply is being read aloud.
 */
export function useVoice(onText: (text: string) => void) {
  const [canListen, setCanListen] = useState(false)
  const [canSpeak, setCanSpeak] = useState(false)
  const [listening, setListening] = useState(false)
  const [hearing, setHearing] = useState(false)
  const [on, setOn] = useState(false)
  const [muted, setMuted] = useState(false)
  const [stopped, setStopped] = useState<string | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const spoken = useRef<SpeechSynthesisUtterance | null>(null)
  const recognition = useRef<Recognition | null>(null)
  // ponytail: the device fallback lasts until the page reloads; the first tap of the next visit tries the service again.
  const remoteFailed = useRef(false)
  const preparing = useRef(false)
  const retry = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setCanListen(Boolean(recognizer()))
    try {
      setOn(localStorage.getItem(MUTED) === '0')
    } catch {}
    if (!('speechSynthesis' in window)) return
    const check = () => setCanSpeak(Boolean(localVoice()))
    check()
    speechSynthesis.addEventListener('voiceschanged', check)
    return () => {
      speechSynthesis.removeEventListener('voiceschanged', check)
      speechSynthesis.cancel()
      if (retry.current) clearTimeout(retry.current)
      const r = recognition.current
      recognition.current = null
      r?.stop()
    }
  }, [])

  async function listen() {
    if (retry.current || recognition.current) {
      if (retry.current) clearTimeout(retry.current)
      retry.current = null
      // The session is let go before the browser ends it: a session that never ends must not hold the button.
      const r = recognition.current
      recognition.current = null
      r?.stop()
      setHearing(false)
      return setListening(false)
    }
    const Make = recognizer()
    if (!Make || preparing.current) return
    setStopped(null)
    if (!remoteFailed.current) return begin(Make, false, 0)
    preparing.current = true
    const state = await Make.available?.(LOCAL)
    if (state === 'downloadable' || state === 'downloading') {
      setStopped(DOWNLOADING)
      const installed = await Make.install?.(LOCAL).catch(() => false)
      preparing.current = false
      if (!installed) return setStopped(NOT_DOWNLOADED)
      setStopped(null)
    }
    preparing.current = false
    if (state === 'unavailable' || state === undefined) return setStopped(STOPPED.network)
    begin(Make, true, 0)
  }

  /** One recognition session. On the device it can end "aborted" while its engine starts, so it tries again. */
  function begin(Make: Recognizer, local: boolean, tries: number) {
    const r = new Make()
    r.lang = 'pt-BR'
    r.continuous = true
    r.interimResults = true
    if (local) r.processLocally = true
    let next: 'again' | 'device' | null = null
    r.onstart = () => {
      if (recognition.current === r) setHearing(true)
    }
    r.onresult = (event) => {
      setStopped(null)
      onText(Array.from(event.results, (result) => result[0]?.transcript ?? '').join(''))
    }
    r.onerror = (event) => {
      if (recognition.current !== r) return
      if (event.error === 'aborted' && local && tries < 3) next = 'again'
      else if (event.error === 'network' && !local && Make.available) next = 'device'
      else setStopped(STOPPED[event.error] ?? 'O microfone parou. Toque nele para falar de novo.')
    }
    r.onend = () => {
      if (recognition.current !== r) return
      recognition.current = null
      setHearing(false)
      if (next === 'again') {
        retry.current = setTimeout(() => {
          retry.current = null
          begin(Make, true, tries + 1)
        }, 1500)
        return
      }
      if (next === 'device') {
        remoteFailed.current = true
        return void toDevice(Make)
      }
      setListening(false)
    }
    recognition.current = r
    speechSynthesis?.cancel()
    r.start()
    setListening(true)
  }

  /** After the speech service failed: go on with the device's recognition if it is here, or say it can be downloaded. */
  async function toDevice(Make: Recognizer) {
    const state = await Make.available?.(LOCAL)
    if (state === 'available') return begin(Make, true, 0)
    setListening(false)
    setStopped(state === 'downloadable' || state === 'downloading' ? DOWNLOAD : STOPPED.network)
  }

  function speak(text: string) {
    const voice = canSpeak && on && !muted ? localVoice() : undefined
    if (!voice || !text) return
    const line = new SpeechSynthesisUtterance(text)
    line.voice = voice
    line.lang = voice.lang
    // A line cut short by the next one ends after that one starts, so only the line being read may say the voice stopped.
    const ended = () => {
      if (spoken.current === line) setSpeaking(false)
    }
    line.onstart = () => setSpeaking(true)
    line.onend = ended
    line.onerror = ended
    spoken.current = line
    speechSynthesis.cancel()
    speechSynthesis.speak(line)
  }

  function toggleMute() {
    if (!muted) speechSynthesis.cancel()
    setMuted(!muted)
  }

  function toggleOn() {
    if (on) speechSynthesis.cancel()
    setOn(!on)
    try {
      localStorage.setItem(MUTED, on ? '1' : '0')
    } catch {}
  }

  return { canListen, canSpeak, on, listening, hearing, muted, stopped, speaking, listen, speak, toggleMute, toggleOn }
}
