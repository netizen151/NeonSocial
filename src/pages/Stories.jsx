import { useEffect, useMemo, useState } from 'react'
import { useApp, useToast } from '../state/AppState.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icons.jsx'

const REACTIONS = ['🔥', '😂', '❤️', '😮', '👏']

export default function Stories() {
  const { state, currentUser, dispatch } = useApp()
  const toast = useToast()
  const [showCompose, setShowCompose] = useState(false)
  const [active, setActive] = useState(null)
  const [filter, setFilter] = useState('all') // all, public, private, friends

  // Group stories by user
  const grouped = useMemo(() => {
    const live = state.stories.filter(s => s.expiresAt > Date.now())
    const map = {}
    live.forEach(s => { (map[s.userId] = map[s.userId] || []).push(s) })
    return Object.entries(map).map(([uid, stories]) => ({ user: state.users[uid], stories }))
  }, [state.stories, state.users])

  const visible = grouped.filter(g => {
    if (filter === 'public') return g.stories.some(s => s.visibility === 'public')
    if (filter === 'private') return g.stories.some(s => s.visibility === 'private')
    return true
  })

  const myStories = grouped.find(g => g.user?.id === currentUser?.id)?.stories || []

  return (
    <div className="px-4 md:px-8 py-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Stories</h1>
          <p className="text-muted text-sm">Snaps disappear after 24 hours.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'public', 'private'].map(f => (
            <button key={f} className={`chip ${filter===f?'active':''}`} onClick={() => setFilter(f)}>{f}</button>
          ))}
          <button className="btn btn-primary" onClick={() => currentUser ? setShowCompose(true) : toast('Sign in to post')}>
            <Icon.Camera s={18} /> New Snap
          </button>
        </div>
      </div>

      {/* Friends ribbon */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
        <button onClick={() => currentUser ? setShowCompose(true) : toast('Sign in')} className="shrink-0 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center border-2 border-dashed border-border">
            <Icon.Plus s={26} />
          </div>
          <div className="text-xs mt-1">Your story</div>
        </button>
        {visible.length === 0 ? (
          <div className="text-sm text-muted self-center pl-3">No active stories.</div>
        ) : visible.map(({ user, stories }) => (
          <button key={user.id} onClick={() => setActive({ user, stories, idx: 0 })} className="shrink-0 text-center">
            <Avatar user={user} size={64} ring />
            <div className="text-xs mt-1 max-w-[72px] truncate">@{user.username}</div>
            <div className="text-[10px] text-muted">{stories.length} snap{stories.length>1?'s':''}</div>
          </button>
        ))}
      </div>

      {/* My snaps */}
      <section className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold">My snaps</h2>
          <span className="text-xs text-muted">{myStories.length} active · expires in 24h</span>
        </div>
        {myStories.length === 0 ? (
          <p className="text-sm text-muted">You haven&apos;t posted any snaps. They auto-delete after 24h.</p>
        ) : (
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {myStories.map(s => (
              <div key={s.id} className="relative aspect-[9/16] rounded-xl overflow-hidden border border-border bg-black/40">
                {s.media && (s.mediaType?.startsWith('video') ? (
                  <video src={s.media} className="w-full h-full object-cover" muted />
                ) : (
                  <img src={s.media} alt="" className="w-full h-full object-cover" />
                ))}
                {!s.media && <div className="absolute inset-0 flex items-center justify-center text-3xl"
                                  style={{ background: 'linear-gradient(135deg, rgb(var(--accent) / 0.6), rgb(var(--accent2) / 0.6))' }}>
                  💬
                </div>}
                <div className="absolute bottom-1 left-1 right-1 text-[10px] text-white/90 line-clamp-2">{s.caption}</div>
                <button onClick={() => dispatch({ type: 'DELETE_STORY', storyId: s.id })}
                        className="absolute top-1 right-1 p-1 rounded bg-black/60 hover:bg-black/80"><Icon.Trash s={14} /></button>
                <div className="absolute top-1 left-1 chip text-[10px] !py-0 !px-1.5">{s.viewers?.length || 0} <Icon.Eye s={10} /></div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showCompose && <SnapComposer onClose={() => setShowCompose(false)} />}
      {active && <StoryViewer initial={active} onClose={() => setActive(null)} />}
    </div>
  )
}

function SnapComposer({ onClose }) {
  const { currentUser, dispatch } = useApp()
  const [media, setMedia] = useState('')
  const [mediaType, setMediaType] = useState('')
  const [caption, setCaption] = useState('')
  const [visibility, setVisibility] = useState('public')

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setMediaType(file.type)
    const reader = new FileReader()
    reader.onload = () => setMedia(reader.result)
    reader.readAsDataURL(file)
  }
  function submit(e) {
    e.preventDefault()
    dispatch({ type: 'POST_STORY', story: { userId: currentUser.id, media, mediaType, caption: caption.trim(), visibility } })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} className="card glass-strong w-full max-w-md p-6 space-y-3" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">New Snap</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-elevated"><Icon.Close s={20} /></button>
        </div>
        <label className="block">
          <span className="text-xs text-muted">Image or video</span>
          <input type="file" accept="image/*,video/*" className="block w-full text-sm mt-1" onChange={handleFile} />
        </label>
        {media && (mediaType.startsWith('video') ? (
          <video src={media} className="w-full max-h-64 rounded-xl" controls />
        ) : (
          <img src={media} alt="" className="w-full max-h-64 rounded-xl object-contain bg-black/30" />
        ))}
        <label className="block">
          <span className="text-xs text-muted">Caption</span>
          <input className="input mt-1" value={caption} onChange={e => setCaption(e.target.value)} placeholder="Say something" />
        </label>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">Visibility:</span>
          {['public', 'friends', 'private'].map(v => (
            <button key={v} type="button" className={`chip ${visibility===v?'active':''}`} onClick={() => setVisibility(v)}>
              {v === 'public' ? <><Icon.Globe s={12} /> Public</> : v === 'friends' ? '👥 Friends' : <><Icon.Lock s={12} /> Private</>}
            </button>
          ))}
        </div>
        <button type="submit" className="btn btn-primary w-full"><Icon.Send s={16} /> Post snap</button>
      </form>
    </div>
  )
}

function StoryViewer({ initial, onClose }) {
  const { currentUser, dispatch } = useApp()
  const [idx, setIdx] = useState(initial.idx || 0)
  const story = initial.stories[idx]

  useEffect(() => {
    if (!story || !currentUser) return
    dispatch({ type: 'VIEW_STORY', storyId: story.id, userId: currentUser.id })
  }, [story, currentUser, dispatch])

  useEffect(() => {
    const t = setTimeout(() => {
      if (idx < initial.stories.length - 1) setIdx(idx + 1)
      else onClose()
    }, 5000)
    return () => clearTimeout(t)
  }, [idx, initial.stories.length, onClose])

  if (!story) return null

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center" onClick={onClose}>
      <div className="relative w-full max-w-md aspect-[9/16] bg-black overflow-hidden md:rounded-2xl" onClick={e => e.stopPropagation()}>
        {/* progress bars */}
        <div className="absolute top-2 left-2 right-2 z-10 flex gap-1">
          {initial.stories.map((_, i) => (
            <div key={i} className="flex-1 h-1 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full bg-white" style={{
                width: i < idx ? '100%' : i === idx ? '100%' : '0%',
                transition: i === idx ? 'width 5s linear' : 'none',
              }} />
            </div>
          ))}
        </div>
        <div className="absolute top-5 left-2 right-2 z-10 flex items-center gap-2 text-white">
          <Avatar user={initial.user} size={32} />
          <span className="font-semibold text-sm">@{initial.user.username}</span>
          <button onClick={onClose} className="ml-auto p-1.5 rounded-full bg-white/10"><Icon.Close s={18} /></button>
        </div>

        {story.media ? (
          story.mediaType?.startsWith('video') ? (
            <video src={story.media} className="absolute inset-0 w-full h-full object-cover" autoPlay muted playsInline />
          ) : (
            <img src={story.media} alt="" className="absolute inset-0 w-full h-full object-cover" />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white/90 text-2xl text-center p-6"
               style={{ background: 'linear-gradient(135deg, rgb(var(--accent) / 0.7), rgb(var(--accent2) / 0.7))' }}>
            {story.caption || '✨'}
          </div>
        )}

        <div className="absolute left-0 top-0 bottom-0 w-1/3" onClick={e => { e.stopPropagation(); setIdx(Math.max(0, idx - 1)) }} />
        <div className="absolute right-0 top-0 bottom-0 w-1/3" onClick={e => { e.stopPropagation(); idx < initial.stories.length - 1 ? setIdx(idx + 1) : onClose() }} />

        <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center gap-2">
          <div className="text-white text-sm flex-1 line-clamp-2">{story.caption}</div>
        </div>
        <div className="absolute bottom-12 right-3 z-10 flex flex-col gap-1.5">
          {REACTIONS.map(em => (
            <button key={em} onClick={() => dispatch({ type: 'REACT_STORY', storyId: story.id, emoji: em })}
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-lg">{em}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
