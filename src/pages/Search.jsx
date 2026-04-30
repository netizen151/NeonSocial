import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppState.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icons.jsx'

const TYPES = ['All', 'Users', 'Rooms', 'Videos', 'Stories', 'Hashtags', 'AI', 'Trending']

export default function Search() {
  const { state } = useApp()
  const [q, setQ] = useState('')
  const [type, setType] = useState('All')

  const r = q.trim().toLowerCase().replace(/^#/, '')

  const results = useMemo(() => {
    if (!r) return null
    const users = Object.values(state.users).filter(u =>
      u.username.toLowerCase().includes(r) || u.displayName.toLowerCase().includes(r))
    const rooms = Object.values(state.rooms).filter(rm =>
      rm.name.toLowerCase().includes(r) || (rm.description||'').toLowerCase().includes(r))
    const videos = state.videos.filter(v =>
      (v.caption||'').toLowerCase().includes(r) ||
      (v.tags||[]).some(t => t.toLowerCase().includes(r)) ||
      (state.users[v.userId]?.username || '').toLowerCase().includes(r))
    const stories = state.stories.filter(s => (s.caption||'').toLowerCase().includes(r))
    const hashtags = Array.from(new Set(state.videos.flatMap(v => (v.tags||[])))).filter(t => t.toLowerCase().includes(r))
    const ai = state.aiConversations.filter(c => c.title.toLowerCase().includes(r) || c.messages.some(m => m.content?.toLowerCase().includes(r)))
    return { users, rooms, videos, stories, hashtags, ai }
  }, [r, state])

  const trending = useMemo(() => {
    const counts = {}
    state.videos.forEach(v => (v.tags||[]).forEach(t => counts[t] = (counts[t]||0) + 1 + (v.likes?.length||0)))
    return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8)
  }, [state.videos])

  return (
    <div className="px-4 md:px-8 py-6 max-w-4xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold">Search</h1>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"><Icon.Search s={18} /></div>
        <input className="input pl-10" placeholder="Search users, rooms, videos, hashtags…" value={q} onChange={e => setQ(e.target.value)} autoFocus />
      </div>
      <div className="flex flex-wrap gap-2">
        {TYPES.map(t => <button key={t} className={`chip ${type===t?'active':''}`} onClick={() => setType(t)}>{t}</button>)}
      </div>

      {!results && (
        <div className="card p-5">
          <h2 className="font-bold mb-2 flex items-center gap-2"><Icon.Trending s={16} /> Trending hashtags</h2>
          {trending.length === 0 ? (
            <p className="text-sm text-muted">No trending tags yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {trending.map(([t, n]) => (
                <button key={t} className="chip" onClick={() => setQ('#' + t)}><Icon.Hash s={12} /> {t} <span className="opacity-60">{n}</span></button>
              ))}
            </div>
          )}
        </div>
      )}

      {results && (type === 'All' || type === 'Users') && results.users.length > 0 && (
        <Section title="Users">
          {results.users.map(u => (
            <Link key={u.id} to={`/profile/${u.username}`} className="flex items-center gap-3 p-2 rounded-xl hover:bg-elevated">
              <Avatar user={u} size={36} />
              <div className="min-w-0">
                <div className="font-semibold truncate flex items-center gap-1">{u.displayName} {u.verified && <span className="text-blue-400 text-xs">✓</span>}</div>
                <div className="text-xs text-muted truncate">@{u.username}</div>
              </div>
            </Link>
          ))}
        </Section>
      )}
      {results && (type === 'All' || type === 'Rooms') && results.rooms.length > 0 && (
        <Section title="Rooms">
          {results.rooms.map(rm => (
            <Link key={rm.id} to={`/rooms/${rm.id}`} className="flex items-center gap-3 p-2 rounded-xl hover:bg-elevated">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold" style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>#</div>
              <div className="min-w-0"><div className="font-semibold truncate">{rm.name}</div><div className="text-xs text-muted truncate">{rm.category} · {rm.members.length} members</div></div>
            </Link>
          ))}
        </Section>
      )}
      {results && (type === 'All' || type === 'Videos') && results.videos.length > 0 && (
        <Section title="Videos">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {results.videos.map(v => (
              <Link key={v.id} to="/videos" className="card overflow-hidden aspect-[9/16] relative bg-black/40">
                {v.cover && <img src={v.cover} alt="" className="w-full h-full object-cover opacity-90" />}
                <div className="absolute bottom-2 left-2 right-2 text-xs text-white line-clamp-2">{v.caption}</div>
              </Link>
            ))}
          </div>
        </Section>
      )}
      {results && (type === 'All' || type === 'Hashtags') && results.hashtags.length > 0 && (
        <Section title="Hashtags">
          <div className="flex flex-wrap gap-2">
            {results.hashtags.map(t => <button key={t} className="chip" onClick={() => setQ('#' + t)}><Icon.Hash s={12} />{t}</button>)}
          </div>
        </Section>
      )}
      {results && (type === 'All' || type === 'AI') && results.ai.length > 0 && (
        <Section title="AI conversations">
          {results.ai.map(c => (
            <Link key={c.id} to={`/ai/${c.id}`} className="flex items-center gap-2 p-2 rounded-xl hover:bg-elevated">
              <Icon.AI s={16} /> <span className="truncate">{c.title}</span>
            </Link>
          ))}
        </Section>
      )}
      {results && results.users.length+results.rooms.length+results.videos.length+results.hashtags.length+results.ai.length+results.stories.length === 0 && (
        <div className="card p-6 text-center text-sm text-muted">No matches for &quot;{q}&quot;.</div>
      )}
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="card p-3">
      <div className="text-xs uppercase tracking-wide text-muted px-1 mb-1">{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  )
}
