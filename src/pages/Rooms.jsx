import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp, useToast } from '../state/AppState.jsx'
import Icon from '../components/Icons.jsx'

const CATEGORIES = ['All', 'General', 'Gaming', 'Music', 'School', 'AI Help', 'Private Rooms']

export default function Rooms() {
  const { state, currentUser } = useApp()
  const toast = useToast()
  const nav = useNavigate()
  const [cat, setCat] = useState('All')
  const [query, setQuery] = useState('')
  const [show, setShow] = useState(false)

  const rooms = useMemo(() => {
    let list = Object.values(state.rooms)
    if (cat !== 'All') list = list.filter(r => cat === 'Private Rooms' ? r.isPrivate : r.category === cat)
    if (query) list = list.filter(r =>
      r.name.toLowerCase().includes(query.toLowerCase()) ||
      (r.description||'').toLowerCase().includes(query.toLowerCase())
    )
    return list.sort((a,b) => (b.members?.length||0) - (a.members?.length||0))
  }, [state.rooms, cat, query])

  return (
    <div className="px-4 md:px-8 py-6 max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Rooms</h1>
          <p className="text-muted text-sm">Real-time community chat. Create or join one.</p>
        </div>
        <button className="btn btn-primary" onClick={() => currentUser ? setShow(true) : (toast('Sign in to create a room'), nav('/signin'))}>
          <Icon.Plus s={18} /> Create room
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(c => (
          <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"><Icon.Search s={18} /></div>
        <input className="input pl-10" placeholder="Search rooms" value={query} onChange={e => setQuery(e.target.value)} />
      </div>

      {rooms.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-3xl mb-2">💬</div>
          <h3 className="text-lg font-bold">No rooms yet</h3>
          <p className="text-sm text-muted mt-1">Be the first to create a room. Invite friends with a link.</p>
          <button className="btn btn-primary mt-4" onClick={() => currentUser ? setShow(true) : nav('/signin')}>
            <Icon.Plus s={18} /> Create the first room
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rooms.map(r => (
            <Link key={r.id} to={`/rooms/${r.id}`} className="card p-4 hover:border-accent/50 transition relative overflow-hidden group">
              {r.banner && <div className="absolute inset-0 opacity-15" style={{ background: `center/cover url(${r.banner})` }} />}
              <div className="relative flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
                     style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>
                  {r.isPrivate ? <Icon.Lock s={18} /> : '#'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate flex items-center gap-1.5">
                    {r.name}
                    {r.isPrivate && <span className="chip text-[10px] !py-0">Private</span>}
                  </div>
                  <div className="text-xs text-muted truncate">{r.category} · {r.members.length} member{r.members.length!==1?'s':''}</div>
                </div>
              </div>
              {r.description && <p className="relative text-xs text-muted mt-2 line-clamp-2">{r.description}</p>}
            </Link>
          ))}
        </div>
      )}

      {show && <CreateRoomModal onClose={() => setShow(false)} />}
    </div>
  )
}

function CreateRoomModal({ onClose }) {
  const { dispatch } = useApp()
  const toast = useToast()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [category, setCategory] = useState('General')
  const [isPrivate, setIsPrivate] = useState(false)
  const [description, setDescription] = useState('')
  const [banner, setBanner] = useState('')

  function handleFile(e) {
    const f = e.target.files?.[0]; if (!f) return
    const r = new FileReader()
    r.onload = () => setBanner(r.result)
    r.readAsDataURL(f)
  }

  function submit(e) {
    e.preventDefault()
    if (!name.trim()) return toast('Name required')
    dispatch({ type: 'CREATE_ROOM', name: name.trim(), category, isPrivate, description: description.trim(), banner })
    toast('Room created')
    setTimeout(() => {
      const fresh = Object.values(JSON.parse(localStorage.getItem('neonsocial:v1'))?.rooms || {}).slice(-1)[0]
      if (fresh) nav(`/rooms/${fresh.id}`)
    }, 30)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} className="card glass-strong w-full max-w-md p-6 space-y-3" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Create room</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-elevated"><Icon.Close s={20} /></button>
        </div>
        <label className="block">
          <span className="text-xs text-muted">Name</span>
          <input className="input mt-1" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. neon-lounge" autoFocus />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Description</span>
          <textarea className="input mt-1" rows="2" value={description} onChange={e => setDescription(e.target.value)} placeholder="What's this room about?" />
        </label>
        <div className="flex flex-wrap gap-2">
          {['General', 'Gaming', 'Music', 'School', 'AI Help'].map(c => (
            <button type="button" key={c} className={`chip ${category===c?'active':''}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
          <Icon.Lock s={14} /> Private (invite-only)
        </label>
        <label className="block">
          <span className="text-xs text-muted">Banner (optional)</span>
          <input type="file" accept="image/*" className="block w-full text-sm mt-1" onChange={handleFile} />
        </label>
        <button type="submit" className="btn btn-primary w-full"><Icon.Plus s={16} /> Create</button>
      </form>
    </div>
  )
}
