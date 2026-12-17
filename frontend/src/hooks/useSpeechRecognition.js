import { useCallback, useEffect, useRef, useState } from 'react'

const errorMessages = {
  'not-allowed': 'Microphone access was blocked. Allow it in your browser settings and try again.',
  'service-not-allowed': 'Speech recognition is not allowed by this browser or device.',
  'no-speech': 'No speech was detected. Try again and speak a little closer to the microphone.',
  'audio-capture': 'No microphone was found. Connect a microphone and try again.',
  network: 'Speech recognition needs a network connection. Check your connection and try again.',
}

function mergeTranscript(base, transcript) {
  const spoken = transcript.trim()
  if (!spoken) return base
  return base.trim() ? `${base.trim()} ${spoken}` : spoken
}

export function useSpeechRecognition({ language, value, onChange }) {
  const recognitionRef = useRef(null)
  const baseTextRef = useRef('')
  const mountedRef = useRef(true)
  const [supported, setSupported] = useState(false)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    mountedRef.current = true
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    setSupported(Boolean(Recognition))
    return () => {
      mountedRef.current = false
      recognitionRef.current?.abort()
      recognitionRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    const recognition = recognitionRef.current
    if (!recognition) return
    if (mountedRef.current) setStatus('processing')
    recognition.stop()
  }, [])

  const start = useCallback(() => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setSupported(false)
      setStatus('unsupported')
      return
    }
    if (recognitionRef.current) return

    const recognition = new Recognition()
    baseTextRef.current = value
    recognition.lang = language
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.onstart = () => {
      if (mountedRef.current) {
        setError('')
        setStatus('listening')
      }
    }
    recognition.onresult = event => {
      let finalText = ''
      let interimText = ''
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (result.isFinal) finalText += result[0].transcript
        else interimText += result[0].transcript
      }
      const recognized = `${finalText} ${interimText}`.trim()
      if (recognized) onChange(mergeTranscript(baseTextRef.current, recognized))
    }
    recognition.onerror = event => {
      if (!mountedRef.current || event.error === 'aborted') return
      setError(errorMessages[event.error] || 'Voice input encountered an unexpected error. Please try again.')
      setStatus('error')
    }
    recognition.onend = () => {
      recognitionRef.current = null
      if (mountedRef.current) setStatus(current => (current === 'error' || current === 'unsupported' ? current : 'idle'))
    }
    recognitionRef.current = recognition
    try { recognition.start() } catch {
      recognitionRef.current = null
      setError('Voice input could not start. Please try again.')
      setStatus('error')
    }
  }, [language, onChange, value])

  const clearTranscript = useCallback(() => {
    baseTextRef.current = ''
    onChange('')
    setError('')
  }, [onChange])

  return { supported, status, error, start, stop, clearTranscript }
}
