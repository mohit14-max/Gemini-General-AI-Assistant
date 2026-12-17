import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

function InlineText({ text }) {
  const pieces = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
  return pieces.map((piece, index) => {
    if (piece.startsWith('`')) return <code key={index}>{piece.slice(1, -1)}</code>
    if (piece.startsWith('**')) return <strong key={index}>{piece.slice(2, -2)}</strong>
    return piece
  })
}

function MessageContent({ text }) {
  const blocks = text.split(/```([\s\S]*?)```/g)
  return blocks.map((block, index) => {
    if (index % 2) {
      const [language, ...code] = block.replace(/^\n/, '').split('\n')
      return <pre key={index}><span>{language || 'code'}</span><code>{code.join('\n')}</code></pre>
    }
    return block.split('\n').map((line, lineIndex) => {
      if (line.startsWith('### ')) return <h4 key={`${index}-${lineIndex}`}><InlineText text={line.slice(4)} /></h4>
      if (line.startsWith('## ')) return <h3 key={`${index}-${lineIndex}`}><InlineText text={line.slice(3)} /></h3>
      if (line.startsWith('# ')) return <h2 key={`${index}-${lineIndex}`}><InlineText text={line.slice(2)} /></h2>
      if (/^[-*] /.test(line)) return <div className="markdown-list" key={`${index}-${lineIndex}`}>• <InlineText text={line.slice(2)} /></div>
      if (/^\d+\. /.test(line)) return <div className="markdown-list" key={`${index}-${lineIndex}`}><InlineText text={line} /></div>
      return line ? <p key={`${index}-${lineIndex}`}><InlineText text={line} /></p> : <br key={`${index}-${lineIndex}`} />
    })
  })
}

export default function ChatMessage({ role, children, sources = [] }) {
  const [copied, setCopied] = useState(false)
  const text = String(children)

  async function copyResponse() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch { /* Clipboard access is optional. */ }
  }

  return (
    <div className={`message ${role}`}>
      <div className="avatar">{role === 'assistant' ? 'AI' : 'YOU'}</div>
      <div className="bubble"><MessageContent text={text} />{sources.length > 0 && <div className="sources"><span>Live sources</span>{sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<small>{source.domain || new URL(source.url).hostname}</small>{source.published_date && <small>Published: {source.published_date}</small>}<small>Retrieved: {source.timestamp}</small></a>)}</div>}{role === 'assistant' && <button className="copy-response" type="button" onClick={copyResponse} aria-label="Copy response">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy'}</button>}</div>
    </div>
  )
}
