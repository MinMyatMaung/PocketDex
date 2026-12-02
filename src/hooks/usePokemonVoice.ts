import { useCallback, useEffect, useRef, useState } from 'react'

export function usePokemonVoice() {
  // Tracks playback so Speak, Stop, and error messages stay in sync.
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceError, setVoiceError] = useState('')

  // Keeps the speech request and its cancellation function between renders.
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const cancelRef = useRef<(() => void) | null>(null)

  // Checks browser support before touching the speech APIs.
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window

  // Initializes voices and cancels pending or active speech when the component unmounts.
  useEffect(() => {
    if (!isSupported) return

    window.speechSynthesis.getVoices()

    return () => {
      cancelRef.current?.()
      cancelRef.current = null
    }
  }, [isSupported])

  // Stops either voice loading or narration, then resets the buttons.
  const stop = useCallback(() => {
    cancelRef.current?.()
    cancelRef.current = null
    setIsSpeaking(false)
    }, [])

  // Starts a fresh reading when the Speak button calls this function.
  const speak = useCallback((text: string) => {
    if (!isSupported || !text.trim()) return

    stop()
    setVoiceError('')
    setIsSpeaking(true)

    const synth = window.speechSynthesis

    // Removes the voice listener and timeout after loading finishes or is canceled.
    function clearWaiting() {
      synth.removeEventListener('voiceschanged', trySpeaking)
      window.clearTimeout(timeoutId)
    }

    function trySpeaking() {
      const voices = synth.getVoices()

      // Waits for voiceschanged if the list is still empty.
      if (voices.length === 0) return

      clearWaiting()
      cancelRef.current = null

      // Selects Evan and reports when the browser does not expose that voice.
      const evan = voices.find((voice) =>
        voice.name.toLowerCase().includes('evan'),
      )

      if (!evan) {
        setIsSpeaking(false)
        setVoiceError(
          'Speech is unavailable in this browser. Please open PocketDex in Chrome on your Mac.',
        )
        return
      }

      // Creates narration with pitch 0.9 and rate 1.00.
      const utterance = new SpeechSynthesisUtterance(text)

      utterance.voice = evan
      utterance.pitch = 0.9
      utterance.rate = 1.00

      utteranceRef.current = utterance

      // Releases the request and resets the buttons when playback finishes.
      function finish() {
        utteranceRef.current = null
        cancelRef.current = null
        setIsSpeaking(false)
      }

      utterance.onend = finish

      // Ignores normal cancellation and reports other playback failures.
      utterance.onerror = (event) => {
        finish()

        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          setVoiceError(`Speech playback failed: ${event.error}`)
        }
      }

      // Detaches callbacks before canceling so old speech cannot update the screen.
      cancelRef.current = () => {
        utterance.onend = null
        utterance.onerror = null
        utteranceRef.current = null
        synth.cancel()
      }

      try {
        synth.speak(utterance)
      } catch {
        cancelRef.current?.()
        finish()
        setVoiceError('Speech could not start. Please try again.')
      }
    }

    // Waits for voices and reports a timeout if the voice list does not load.
    synth.addEventListener('voiceschanged', trySpeaking)

    const timeoutId = window.setTimeout(() => {
      clearWaiting()
      cancelRef.current = null
      setIsSpeaking(false)
      setVoiceError('The voice list did not load. Please try Speak again.')
    }, 8000)

    cancelRef.current = clearWaiting

    // Attempts playback immediately because the voices may already be available.
    trySpeaking()
  }, [isSupported, stop])

  return { speak, stop, isSpeaking, isSupported, voiceError }
}