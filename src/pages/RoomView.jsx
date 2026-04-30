import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp, useToast } from '../state/AppState.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icons.jsx'

const REACTIONS = ['❤️', '😂', '🔥', '👏', '😮', '🎉']
const GIFS = [
  'https://media.giphy.com/media/3oz8xRD9ftLi6w0YQE/giphy.gif',
  'https://media.giphy.com/media/26FPCXdkvDbkBLAQU/giphy.gif',
  'https://media.giphy.com/media/3o7TKr2eYXbZyREwYM/giphy.gif',
]
const EMOJIS = ['😀','😂','😍','😎','🤔','😢','🔥','💯','🎉','✨','💜','🚀','👀','🙌','👍','👎']

const TYPING_KEY = 'neonsocial:typing'

export default function RoomView() {
  const { roomId } = useParams()
  const { state, currentUser, dispatch, isAdmin } = useApp()
  const toast = useToast()
  const nav = useNavigate()
  const room = state.rooms[roomId]
  const messages = state.messages[roomId] || []
  const banned = (state.bans[roomId] || []).includes(currentUser?.id)
  const muted = (state.mutes[roomId] || []).includes(currentUser?.id)

  const [text, setText] = useState('')
  const [showMembers, setShowMembers] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showGifs, setShowGifs] = useState(false)
  const [showEmojis, setShowEmojis] = useState(false)
  const [typingUsers, setTypingUsers] = useState([])
  const scrollRef = useRef(null)
  const channelRef = useRef(null)

  // Cross-tab typing indicator via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(TYPING_KEY)
    channelRef.current = ch
    const map = new Map()
    ch.onmessage = (e) => {
      if (!e.data || e.data.roomId !== roomId) return
      if (e.data.type === 'typing' && e.data.userId !== currentUser?.id) {
        map.set(e.data.userId, Date.now())
        setTypingUsers([...map.keys()])
      }
    }
    const t = setInterval(() => {
      const now = Date.now()
      let changed = false
      for (const [k, ts] of map) {
        if (now - ts > 3000) { map.delete(k); changed = true }
      }
      if (changed) setTypingUsers([...map.keys()])
    }, 1500)
    return () => { ch.close(); clearInterval(t) }
  }, [roomId, currentUser?.id])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages.length])

  if (!room) {
    return (
      <div className="px-6 py-10 text-center max-w-md mx-auto">
        <p className="text-muted">Room not found.</p>
        <button className="btn btn-ghost mt-3" onClick={() => nav('/rooms')}>Back to rooms</button>
      </div>
    )
  }

  const isMember = currentUser && room.members.includes(currentUser.id)
  const isOwner = currentUser?.id === room.ownerId
  const canMod = isOwner || (room.admins || []).includes(currentUser?.id) || isAdmin()

  function send(content) {
    if (!currentUser) return toast('Sign in to chat')
    if (banned) return toast('You are banned from this room')
    if (muted) return toast('You are muted in this room')
    if (!isMember) dispatch({ type: 'JOIN_ROOM', roomId })
    const message = {
      id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,5)}`,
      userId: currentUser.id,
      content,
      createdAt: Date.now(),
      reactions: {},
    }
    dispatch({ type: 'SEND_MESSAGE', roomId, message })
  }

  function onSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    send({ kind: 'text', text: text.trim() })
    setText('')
  }

  function emitTyping() {
    if (!channelRef.current || !currentUser) return
    channelRef.current.postMessage({ type: 'typing', roomId, userId: currentUser.id, ts: Date.now() })
  }

  function copyInvite() {
    const url = `${location.origin}/rooms/${room.id}?invite=${room.inviteCode}`
    navigator.clipboard?.writeText(url).catch(()=>{})
    toast('Invite link copied')
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] md:h-screen">
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <header className="px-3 md:px-4 py-3 border-b border-border flex items-center gap-2 glass-strong">
          <button className="btn btn-ghost !px-2 !py-1.5" onClick={() => nav('/rooms')}><Icon.Close s={16} /></button>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold"
               style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>
            {room.isPrivate ? <Icon.Lock s={16} /> : '#'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold truncate flex items-center gap-2">
              {room.name}
              <span className="chip !text-[10px] !py-0">{room.category}</span>
            </div>
            <div className="text-xs text-muted truncate">{room.members.length} member{room.members.length!==1?'s':''}{room.description ? ' · ' + room.description : ''}</div>
          </div>
          <button className="btn btn-ghost !px-2" onClick={copyInvite} title="Invite link"><Icon.Share s={16} /></button>
          {canMod && <button className="btn btn-ghost !px-2" onClick={() => setShowSettings(true)}><Icon.Settings s={16} /></button>}
          <button className="btn btn-ghost !px-2 md:hidden" onClick={() => setShowMembers(true)}><Icon.User s={16} /></button>
        </header>

        {/* Pinned */}
        {room.pinned?.length > 0 && (
          <div className="px-3 py-2 border-b border-border bg-elevated/40">
            <div className="text-[11px] text-muted mb-1 flex items-center gap-1"><Icon.Pin s={12} /> Pinned</div>
            {room.pinned.map(pid => {
              const m = messages.find(x => x.id === pid)
              if (!m) return null
              return (
                <div key={pid} className="text-sm truncate">
                  <span className="text-muted">@{state.users[m.userId]?.username}:</span> {m.content?.text}
                </div>
              )
            })}
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-auto scroll-y px-3 md:px-5 py-4 space-y-2.5">
          {messages.length === 0 && (
            <div className="text-center text-sm text-muted py-10">
              No messages yet. Say hi 👋
            </div>
          )}
          {messages.map(m => (
            <Message key={m.id} message={m} room={room} />
          ))}
          {typingUsers.length > 0 && (
            <div className="text-xs text-muted px-2">
              {typingUsers.map(uid => '@' + (state.users[uid]?.username || 'user')).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing…
            </div>
          )}
        </div>

        {/* Composer */}
        <form onSubmit={onSubmit} className="border-t border-border p-2.5 md:p-3 relative">
          {showGifs && (
            <div className="absolute bottom-full left-2 right-2 mb-2 card p-2 grid grid-cols-3 gap-2 max-h-60 overflow-auto scroll-y">
              {GIFS.map(g => (
                <button type="button" key={g} className="rounded-lg overflow-hidden hover:ring-2 hover:ring-accent"
                        onClick={() => { send({ kind: 'gif', url: g }); setShowGifs(false) }}>
                  <img src={g} alt="" className="w-full h-24 object-cover" />
                </button>
              ))}
            </div>
          )}
          {showEmojis && (
            <div className="absolute bottom-full left-2 mb-2 card p-2 grid grid-cols-8 gap-1 w-72 max-h-60 overflow-auto scroll-y">
              {EMOJIS.map(em => (
                <button type="button" key={em} className="text-xl hover:bg-elevated rounded p-1"
                        onClick={() => { setText(prev => prev + em); setShowEmojis(false) }}>{em}</button>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2">
            <button type="button" className="btn btn-ghost !px-2" onClick={() => setShowEmojis(v => !v)} title="Emoji"><Icon.Smile s={18} /></button>
            <button type="button" className="btn btn-ghost !px-2" onClick={() => setShowGifs(v => !v)} title="GIF"><Icon.Gif s={18} /></button>
            <textarea
              rows={1}
              className="input flex-1 resize-none"
              placeholder={banned ? 'You are banned from this room' : muted ? 'You are muted' : `Message #${room.name}…`}
              value={text}
              onChange={e => { setText(e.target.value); emitTyping() }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSubmit(e) } }}
              disabled={banned || muted}
            />
            <button type="submit" className="btn btn-primary" disabled={!text.trim() || banned || muted}><Icon.Send s={16} /></button>
          </div>
        </form>
      </div>

      {/* Members panel */}
      <aside className={`w-72 shrink-0 border-l border-border ${showMembers ? 'fixed inset-0 z-40 bg-black/60 md:relative md:inset-auto md:bg-transparent' : 'hidden md:block'}`}>
        <div className={`h-full ${showMembers ? 'absolute right-0 top-0 bottom-0 w-72 glass-strong md:relative md:bg-transparent' : ''}`}>
          <div className="p-3 border-b border-border flex items-center">
            <div className="font-bold">Members</div>
            <button className="ml-auto md:hidden btn btn-ghost !px-2" onClick={() => setShowMembers(false)}><Icon.Close s={18} /></button>
          </div>
          <div className="p-2 space-y-1 overflow-auto scroll-y h-full">
            {room.members.map(uid => {
              const u = state.users[uid]
              if (!u) return null
              const isUserMod = (room.admins || []).includes(u.id)
              return (
                <div key={uid} className="flex items-center gap-2 p-2 rounded-lg hover:bg-elevated/60">
                  <Avatar user={u} size={28} />
                  <div className="text-sm truncate flex-1">
                    {u.displayName} {u.verified && <span className="text-blue-400">✓</span>}
                    <span className="text-xs text-muted block">@{u.username}{isUserMod ? ' · mod' : ''}</span>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" title="Online" />
                </div>
              )
            })}
          </div>
        </div>
      </aside>

      {showSettings && <RoomSettings room={room} onClose={() => setShowSettings(false)} />}
    </div>
  )
}

function Message({ message, room }) {
  const { state, currentUser, dispatch, isAdmin } = useApp()
  const toast = useToast()
  const u = state.users[message.userId]
  const canMod = currentUser?.id === room.ownerId || (room.admins || []).includes(currentUser?.id) || isAdmin()
  const [showActions, setShowActions] = useState(false)

  function react(em) {
    if (!currentUser) return
    dispatch({ type: 'REACT_MESSAGE', roomId: room.id, messageId: message.id, emoji: em, userId: currentUser.id })
  }

  return (
    <div className="group flex items-start gap-2 relative" onMouseEnter={() => setShowActions(true)} onMouseLeave={() => setShowActions(false)}>
      <Avatar user={u} size={32} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold flex items-center gap-1">{u?.displayName} {u?.verified && <span className="text-blue-400 text-xs">✓</span>}</span>
          <span className="text-xs text-muted">{new Date(message.createdAt).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
        </div>
        <div className="text-sm whitespace-pre-wrap break-words">
          {message.content?.kind === 'gif' ? (
            <img src={message.content.url} alt="" className="mt-1 max-w-xs rounded-xl border border-border" />
          ) : (
            message.content?.text
          )}
        </div>
        {Object.keys(message.reactions || {}).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(message.reactions).map(([em, users]) => (
              <button key={em} onClick={() => react(em)} className="chip !py-0.5 !px-2 !text-xs">
                {em} {users.length}
              </button>
            ))}
          </div>
        )}
      </div>
      {showActions && (
        <div className="absolute -top-3 right-0 card glass-strong p-1 flex items-center gap-0.5 shadow-soft">
          {REACTIONS.map(em => (
            <button key={em} onClick={() => react(em)} className="px-1.5 hover:bg-elevated rounded" title={em}>{em}</button>
          ))}
          {canMod && (
            <>
              <button onClick={() => dispatch({ type: 'PIN_MESSAGE', roomId: room.id, messageId: message.id })}
                      className="p-1 rounded hover:bg-elevated" title="Pin"><Icon.Pin s={14} /></button>
              <button onClick={() => { if (confirm('Delete message?')) dispatch({ type: 'DELETE_MESSAGE', roomId: room.id, messageId: message.id }) }}
                      className="p-1 rounded hover:bg-elevated" title="Delete"><Icon.Trash s={14} /></button>
            </>
          )}
          <button onClick={() => { dispatch({ type: 'REPORT_CONTENT', report: { type: 'message', targetId: message.id, roomId: room.id, reporterId: currentUser?.id, reason: 'reported' } }); toast('Reported') }}
                  className="p-1 rounded hover:bg-elevated" title="Report">⚑</button>
        </div>
      )}
    </div>
  )
}

function RoomSettings({ room, onClose }) {
  const { state, dispatch } = useApp()
  const toast = useToast()
  const nav = useNavigate()
  const [name, setName] = useState(room.name)
  const [description, setDescription] = useState(room.description || '')
  const [category, setCategory] = useState(room.category || 'General')
  const [isPrivate, setIsPrivate] = useState(!!room.isPrivate)
  const [banner, setBanner] = useState(room.banner || '')

  function handleFile(e) {
    const f = e.target.files?.[0]; if (!f) return
    const r = new FileReader(); r.onload = () => setBanner(r.result); r.readAsDataURL(f)
  }
  function save() {
    dispatch({ type: 'UPDATE_ROOM', roomId: room.id, patch: { name, description, category, isPrivate, banner } })
    toast('Saved')
    onClose()
  }
  function del() {
    if (!confirm('Delete this room and all its messages?')) return
    dispatch({ type: 'DELETE_ROOM', roomId: room.id })
    nav('/rooms')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="card glass-strong w-full max-w-lg p-5 space-y-3" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Room settings</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-elevated"><Icon.Close s={20} /></button>
        </div>
        <label className="block">
          <span className="text-xs text-muted">Name</span>
          <input className="input mt-1" value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Description</span>
          <textarea className="input mt-1" rows="2" value={description} onChange={e => setDescription(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          {['General', 'Gaming', 'Music', 'School', 'AI Help'].map(c => (
            <button key={c} type="button" className={`chip ${category===c?'active':''}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
          <Icon.Lock s={14} /> Private (invite-only)
        </label>
        <label className="block">
          <span className="text-xs text-muted">Banner</span>
          <input type="file" accept="image/*" className="block w-full text-sm mt-1" onChange={handleFile} />
          {banner && <img src={banner} alt="" className="mt-2 max-h-24 rounded-lg" />}
        </label>

        {/* Members admin */}
        <div>
          <div className="text-xs text-muted mb-1">Members ({room.members.length})</div>
          <div className="max-h-40 overflow-auto scroll-y space-y-1">
            {room.members.map(uid => {
              const u = state.users[uid]
              if (!u) return null
              const isMuted = (state.mutes[room.id] || []).includes(uid)
              const isBanned = (state.bans[room.id] || []).includes(uid)
              return (
                <div key={uid} className="flex items-center gap-2 text-sm py-1">
                  <Avatar user={u} size={22} />
                  <span className="truncate flex-1">@{u.username}</span>
                  <button className="chip !py-0 !text-[10px]" onClick={() => dispatch({ type: 'TOGGLE_MUTE_MEMBER', roomId: room.id, userId: uid })}>{isMuted ? 'Unmute' : 'Mute'}</button>
                  {isBanned ? (
                    <button className="chip !py-0 !text-[10px]" onClick={() => dispatch({ type: 'UNBAN_MEMBER', roomId: room.id, userId: uid })}>Unban</button>
                  ) : (
                    <button className="chip !py-0 !text-[10px]" onClick={() => dispatch({ type: 'BAN_MEMBER', roomId: room.id, userId: uid })}>Ban</button>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button className="btn btn-primary flex-1" onClick={save}><Icon.Edit s={16} /> Save</button>
          <button className="btn btn-ghost text-red-400 border border-red-400/30" onClick={del}><Icon.Trash s={16} /> Delete</button>
        </div>
      </div>
    </div>
  )
}
