import { useEffect, useMemo, useState } from 'react'
import { Bot, MessageSquare, Plus, Sparkles, Trash2 } from 'lucide-react'
import ChatMessage from './components/ChatMessage'
import VoiceComposer from './components/VoiceComposer'
import { sendMessage } from './services/chatApi'

const STORAGE_KEY = 'general-ai-assistant-conversations'
const welcome = { role: 'assistant', text: 'Hello! I’m your general AI assistant. Ask me anything — from coding and research to writing, maths, ideas, or everyday questions.', welcome: true }
const liveSearchPattern = /\b(latest|current|today|today's|now|news|recent|live|price|prices|release|released|announcement|announced|score|update|updates|current events|search (?:the )?web|look up|find online)\b/i

function createConversation() {
  return { id: crypto.randomUUID(), title: 'New conversation', messages: [welcome], createdAt: Date.now() }
}

function loadConversations() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) && saved.length ? saved : [createConversation()]
  } catch { return [createConversation()] }
}

function makeTitle(text) {
  return text.trim().replace(/\s+/g, ' ').slice(0, 42) || 'New conversation'
}

export default function App() {
  const [conversations, setConversations] = useState(loadConversations)
  const [activeId, setActiveId] = useState(() => conversations[0].id)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingActivity, setLoadingActivity] = useState('Thinking…')
  const activeConversation = useMemo(() => conversations.find(chat => chat.id === activeId) || conversations[0], [activeId, conversations])

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations)) }, [conversations])

  function createNewChat() {
    const chat = createConversation()
    setConversations(current => [chat, ...current])
    setActiveId(chat.id)
    setInput('')
  }

  function clearActiveChat() {
    if (!activeConversation || loading) return
    setConversations(current => current.map(chat => chat.id === activeConversation.id ? { ...chat, title: 'New conversation', messages: [welcome] } : chat))
    setInput('')
  }

  async function handleSend(event) {
    event.preventDefault()
    const message = input.trim()
    if (!message || loading || !activeConversation) return

    const chatId = activeConversation.id
    const history = activeConversation.messages.filter(item => !item.welcome).slice(-12).map(({ role, text, sources }) => ({ role, text: sources?.length ? `${text}\n\nPrevious web sources:\n${sources.map(source => `- ${source.title}: ${source.url}`).join('\n')}` : text }))
    setConversations(current => current.map(chat => chat.id === chatId ? { ...chat, title: chat.title === 'New conversation' ? makeTitle(message) : chat.title, messages: [...chat.messages, { role: 'user', text: message }] } : chat))
    setInput('')
    setLoadingActivity(liveSearchPattern.test(message) ? 'Searching the web…' : 'Thinking…')
    setLoading(true)

    try {
      const result = await sendMessage(message, history)
      setConversations(current => current.map(chat => chat.id === chatId ? { ...chat, messages: [...chat.messages, { role: 'assistant', text: result.reply, sources: result.sources || [] }] } : chat))
    } catch (error) {
      setConversations(current => current.map(chat => chat.id === chatId ? { ...chat, messages: [...chat.messages, { role: 'assistant', text: `Sorry, I couldn’t complete that request: ${error.message}` }] } : chat))
    } finally {
      setLoading(false)
      setLoadingActivity('Thinking…')
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon"><Bot size={22}/></div><div><strong>Orion Assistant</strong><span>GENERAL AI WORKSPACE</span></div></div>
        <button className="new-chat" type="button" onClick={createNewChat}><Plus size={17} /> New chat</button>
        <div className="side-label history-label">RECENT CONVERSATIONS</div>
        <nav className="conversation-list" aria-label="Conversations">
          {conversations.map(chat => <button className={`conversation-item ${chat.id === activeConversation?.id ? 'active' : ''}`} type="button" key={chat.id} onClick={() => { setActiveId(chat.id); setInput('') }}><MessageSquare size={15} /><span>{chat.title}</span></button>)}
        </nav>
        <div className="sidebar-footer"><Sparkles size={14}/><span>Gemini-powered general AI assistant</span></div>
      </aside>

      <section className="chat-panel">
        <header className="topbar"><div><span className="eyebrow">YOUR AI WORKSPACE</span><h1>{activeConversation?.title || 'New conversation'}</h1></div><div className="top-actions"><div className="model-pill"><span className="status-dot"/> Gemini</div><button className="clear-chat" type="button" onClick={clearActiveChat} disabled={loading} title="Clear this conversation"><Trash2 size={15}/> Clear</button></div></header>
        <div className="chat-content">
          {activeConversation?.messages.length === 1 && <div className="welcome"><div className="welcome-icon"><Bot size={28}/></div><h2>How can I help?</h2><p>Your AI partner for questions, learning, coding, writing, and ideas.</p></div>}
          <div className="messages">
            {activeConversation?.messages.map((message, index) => <ChatMessage key={`${activeConversation.id}-${index}`} role={message.role} sources={message.sources}>{message.text}</ChatMessage>)}
            {loading && <ChatMessage role="assistant">{loadingActivity}</ChatMessage>}
          </div>
        </div>
        <VoiceComposer value={input} onChange={setInput} disabled={loading} onSubmit={handleSend} />
        <p className="disclaimer">AI can make mistakes. Check important information before relying on it.</p>
      </section>
    </main>
  )
}
