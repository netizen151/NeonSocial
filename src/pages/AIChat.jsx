import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp, useToast } from '../state/AppState.jsx'
import Icon from '../components/Icons.jsx'

const SUGGESTIONS = [
  'Brainstorm 5 viral video ideas about space',
  'Summarize the latest in AI for me',
  'Help me write a friendly bio for my profile',
  'Plan a 7-day study schedule for finals',
  'Suggest cool dark theme color palettes',
  'Translate "good morning" into 10 languages',
]

export default function AIChat() {
  const { state, currentUser, dispatch } = useApp()
  const toast = useToast()
  const nav = useNavigate()
  const { convoId } = useParams()

  const myConvos = useMemo(
    () => state.aiConversations.filter(c => !c.userId || c.userId === currentUser?.id || !currentUser),
    [state.aiConversations, currentUser]
  )
  const active = myConvos.find(c => c.id === convoId) || myConvos[0]

  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const [thinking, setThinking] = useState(false)
  const [showSidebar, setShowSidebar] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [active?.messages?.length, thinking])

  function newChat(initialPrompt) {
    const title = initialPrompt ? initialPrompt.slice(0, 40) : 'New chat'
    dispatch({ type: 'CREATE_AI_CONVO', title })
    // Latest will be at index 0 on next render — reuse latest id
    setTimeout(() => {
      const fresh = (JSON.parse(localStorage.getItem('neonsocial:v1'))?.aiConversations || [])[0]
      if (fresh) {
        nav(`/ai/${fresh.id}`)
        if (initialPrompt) sendIn(fresh.id, initialPrompt)
      }
    }, 30)
  }

  function send(e) {
    e?.preventDefault?.()
    if (!input.trim()) return
    const text = input.trim()
    setInput('')
    if (!active) {
      // create then send
      dispatch({ type: 'CREATE_AI_CONVO', title: text.slice(0, 40) })
      setTimeout(() => {
        const fresh = (JSON.parse(localStorage.getItem('neonsocial:v1'))?.aiConversations || [])[0]
        if (fresh) { nav(`/ai/${fresh.id}`); sendIn(fresh.id, text) }
      }, 30)
    } else {
      sendIn(active.id, text)
    }
  }

  function sendIn(convoId, text) {
    dispatch({ type: 'APPEND_AI_MESSAGE', convoId, message: { id: `m_${Date.now().toString(36)}`, role: 'user', content: text, createdAt: Date.now() } })
    setThinking(true)
    setTimeout(() => {
      dispatch({ type: 'APPEND_AI_MESSAGE', convoId, message: { id: `m_${Date.now().toString(36)}`, role: 'assistant', content: fakeAnswer(text), createdAt: Date.now() } })
      setThinking(false)
    }, 600 + Math.random() * 700)
  }

  function handleVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return toast('Voice input not supported in this browser')
    const r = new SR()
    r.lang = 'en-US'; r.interimResults = false
    r.onresult = (e) => setInput(prev => (prev + ' ' + e.results[0][0].transcript).trim())
    r.onerror = () => toast('Voice input failed')
    r.start()
  }

  function handleFile(e) {
    const f = e.target.files?.[0]; if (!f) return
    setInput(prev => `${prev}\n[Attached: ${f.name} (${Math.round(f.size/1024)}KB)]`.trim())
    toast('File attached (preview only in this prototype)')
  }

  const filteredConvos = myConvos.filter(c => c.title.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="flex h-[calc(100vh-3.5rem)] md:h-screen">
      {/* Sidebar */}
      <aside className={`${showSidebar ? 'fixed inset-0 z-40 bg-black/60 md:relative md:inset-auto md:bg-transparent' : 'hidden md:flex'} md:flex md:w-72 shrink-0 flex-col border-r border-border`}>
        <div className={`flex flex-col h-full ${showSidebar ? 'absolute left-0 top-0 bottom-0 w-72 glass-strong md:relative md:w-full md:bg-transparent' : 'w-full'}`}>
          <div className="p-3 border-b border-border flex items-center gap-2">
            <button className="btn btn-primary flex-1" onClick={() => newChat()}><Icon.Plus s={16} /> New chat</button>
            <button className="md:hidden btn btn-ghost !px-2" onClick={() => setShowSidebar(false)}><Icon.Close s={18} /></button>
          </div>
          <div className="p-3">
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"><Icon.Search s={16} /></div>
              <input className="input pl-9 !py-2" placeholder="Search chats" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="flex-1 overflow-auto scroll-y px-2 pb-3 space-y-1">
            {filteredConvos.length === 0 && <p className="text-xs text-muted px-2">No saved chats yet.</p>}
            {filteredConvos.map(c => (
              <div key={c.id} className={`group flex items-center gap-2 rounded-xl px-2 py-2 cursor-pointer ${active?.id===c.id ? 'bg-elevated' : 'hover:bg-elevated/60'}`}
                   onClick={() => { nav(`/ai/${c.id}`); setShowSidebar(false) }}>
                <Icon.Chat s={16} />
                <input
                  className="bg-transparent text-sm flex-1 outline-none truncate"
                  value={c.title}
                  onChange={e => dispatch({ type: 'RENAME_AI_CONVO', convoId: c.id, title: e.target.value })}
                  onClick={e => e.stopPropagation()}
                />
                <button onClick={(e) => { e.stopPropagation(); if (confirm('Delete this chat?')) dispatch({ type: 'DELETE_AI_CONVO', convoId: c.id }) }}
                        className="opacity-0 group-hover:opacity-100 text-muted hover:text-red-400"><Icon.Trash s={14} /></button>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center gap-2 p-3 border-b border-border">
          <button className="md:hidden btn btn-ghost !px-2" onClick={() => setShowSidebar(true)}><Icon.Menu s={18} /></button>
          <Icon.Sparkles s={18} />
          <h1 className="font-bold">{active?.title || 'AI Assistant'}</h1>
          <span className="chip ml-auto">Beta · local</span>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto scroll-y p-4 md:p-6 space-y-4 max-w-3xl mx-auto w-full">
          {!active || active.messages.length === 0 ? (
            <Welcome suggestions={SUGGESTIONS} onPick={t => setInput(t)} />
          ) : (
            active.messages.map(m => <Bubble key={m.id} m={m} />)
          )}
          {thinking && <Bubble m={{ role: 'assistant', content: '…' }} typing />}
        </div>

        <form onSubmit={send} className="p-3 md:p-4 border-t border-border">
          <div className="max-w-3xl mx-auto flex items-end gap-2">
            <label className="btn btn-ghost !px-2 cursor-pointer" title="Attach file">
              <Icon.Paperclip s={18} />
              <input type="file" className="hidden" onChange={handleFile} />
            </label>
            <button type="button" className="btn btn-ghost !px-2" onClick={handleVoice} title="Voice input"><Icon.Mic s={18} /></button>
            <textarea
              className="input flex-1 resize-none"
              rows={1}
              placeholder="Ask anything…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            />
            <button type="submit" className="btn btn-primary" disabled={!input.trim()}><Icon.Send s={18} /></button>
          </div>
          <div className="text-[10px] text-muted text-center mt-2">Mock responses. In production this would route to a real LLM.</div>
        </form>
      </div>
    </div>
  )
}

function Welcome({ suggestions, onPick }) {
  return (
    <div className="text-center py-10 md:py-16">
      <div className="inline-flex w-14 h-14 rounded-2xl items-center justify-center mb-4"
           style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>
        <Icon.Sparkles s={28} />
      </div>
      <h2 className="text-2xl md:text-3xl font-bold">How can I help?</h2>
      <p className="text-muted mt-2">Brainstorm, summarize, plan, translate — all in one place.</p>
      <div className="mt-6 grid sm:grid-cols-2 gap-2 max-w-xl mx-auto">
        {suggestions.map(s => (
          <button key={s} onClick={() => onPick(s)} className="card p-3 text-sm text-left hover:border-accent/50 hover:bg-elevated transition">
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

function Bubble({ m, typing }) {
  const isUser = m.role === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${isUser ? 'text-white' : 'bg-surface border border-border'}`}
           style={isUser ? { background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' } : undefined}>
        {typing ? <TypingDots /> : m.content}
      </div>
    </div>
  )
}

function TypingDots() {
  return (
    <span className="inline-flex gap-1">
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" style={{animationDelay:'.2s'}} />
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" style={{animationDelay:'.4s'}} />
    </span>
  )
}

function fakeAnswer(prompt) {
  const lower = prompt.toLowerCase()
  if (/hi|hello|hey/.test(lower)) return "Hey! I'm NeonAI — what would you like to brainstorm today?"
  if (/joke/.test(lower)) return "Why don't scientists trust atoms? Because they make up everything. 😄"
  if (/translate/.test(lower)) return "Here are 10 translations of 'good morning':\n• 🇪🇸 Buenos días\n• 🇫🇷 Bonjour\n• 🇩🇪 Guten Morgen\n• 🇮🇹 Buongiorno\n• 🇵🇹 Bom dia\n• 🇯🇵 おはよう (Ohayō)\n• 🇰🇷 좋은 아침 (Joeun achim)\n• 🇨🇳 早上好 (Zǎoshang hǎo)\n• 🇸🇦 صباح الخير (Sabah al-khair)\n• 🇮🇳 सुप्रभात (Suprabhāt)"
  if (/idea|brainstorm|video/.test(lower)) return "Here are 5 ideas:\n1. POV: a day in the life on Mars\n2. Glow-up speedrun timelapse\n3. Quick neon makeup transformation\n4. 3-second dance trend over a viral sound\n5. Behind-the-scenes of building a new feature"
  if (/summary|summarize/.test(lower)) return "Here's a tight summary:\n• Top points first.\n• Followed by supporting details.\n• Then the takeaway.\n\n(Drop in any text and I'll summarize for real.)"
  if (/bio/.test(lower)) return "✨ Try this:\n\"Building cool things on the internet · creator @NeonSocial · DMs open for collabs.\""
  if (/study|schedule/.test(lower)) return "7-day finals plan:\nMon: review notes (90m)\nTue: practice problems (90m)\nWed: weak topic deep-dive (2h)\nThu: full mock exam\nFri: review mistakes\nSat: timed practice + sleep\nSun: light review, then rest."
  if (/color|palette|theme/.test(lower)) return "Try these dark palettes:\n• Midnight neon: #0b0b14 / #a855f7 / #22d3ee\n• Cherry blossom: #1c0c18 / #f472b6 / #fbcfe8\n• Forest: #06120c / #22c55e / #84cc16"
  return "Got it! Here's what I'd do:\n\n1. Break the question into the smallest parts\n2. Tackle each one with a quick example\n3. Wrap up with a concrete next step\n\nWant me to expand any of these?"
}
