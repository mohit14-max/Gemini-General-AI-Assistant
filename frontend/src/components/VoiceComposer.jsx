import { useState } from 'react'
import { Globe2, Mic, Send, Square, Trash2, Volume2 } from 'lucide-react'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'

const languages = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'हिन्दी (India)' },
]

export default function VoiceComposer({ value, onChange, disabled, onSubmit }) {
  const [language, setLanguage] = useState('en-IN')
  const voice = useSpeechRecognition({ language, value, onChange })
  const isListening = voice.status === 'listening'
  const statusText = isListening ? 'Listening — speak naturally, then stop to review.' : voice.status === 'processing' ? 'Finishing your transcription…' : voice.status === 'unsupported' ? 'Voice input is unavailable in this browser. You can still type your message.' : voice.error

  function handleLanguageChange(event) {
    if (isListening) voice.stop()
    setLanguage(event.target.value)
  }

  function handleSubmit(event) {
    if (isListening) voice.stop()
    onSubmit(event)
  }

  return (
    <div className="composer-wrap">
      {statusText && <div className={`voice-status ${voice.status}`} role={voice.status === 'error' ? 'alert' : 'status'}>{isListening ? <span className="recording-pulse" /> : <Volume2 size={14} />}<span>{statusText}</span></div>}
      <form className="composer" onSubmit={handleSubmit}>
        <div className="composer-language" title="Speech recognition language"><Globe2 size={14} /><select value={language} onChange={handleLanguageChange} disabled={disabled || isListening} aria-label="Speech recognition language">{languages.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select></div>
        <input value={value} onChange={event => onChange(event.target.value)} placeholder="Message the assistant…" disabled={disabled} aria-label="Message" />
        {value && !isListening && <button className="icon-button clear-button" type="button" onClick={voice.clearTranscript} disabled={disabled} aria-label="Clear message"><Trash2 size={17} /></button>}
        <button className={`icon-button microphone-button ${isListening ? 'is-listening' : ''}`} type="button" onClick={isListening ? voice.stop : voice.start} disabled={disabled} aria-label={isListening ? 'Stop voice input' : 'Start voice input'} aria-pressed={isListening} title={isListening ? 'Stop recording' : 'Start voice input'}>{isListening ? <Square size={16} fill="currentColor" /> : <Mic size={18} />}</button>
        <button className="send-button" type="submit" disabled={disabled || !value.trim()} aria-label="Send message"><Send size={18}/></button>
      </form>
      <p className="voice-help"><span>{languages.find(item => item.code === language)?.label} selected</span><span>Hinglish recognition depends on your browser; review the text before sending.</span></p>
    </div>
  )
}
