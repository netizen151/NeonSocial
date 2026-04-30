import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp, useToast } from '../state/AppState.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icons.jsx'

const TABS = ['For You', 'Following', 'Trending']

export default function Videos() {
  const { state, currentUser } = useApp()
  const nav = useNavigate()
  const [tab, setTab] = useState('For You')
  const [query, setQuery] = useState('')
  const [showUpload, setShowUpload] = useState(false)

  const filtered = useMemo(() => {
    let list = state.videos.slice()
    if (tab === 'Following' && currentUser) {
      const follows = new Set([currentUser.id, ...(state.following[currentUser.id] || [])])
      list = list.filter(v => follows.has(v.userId))
    } else if (tab === 'Trending') {
      list = list.slice().sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0))
    }
    if (query) {
      const q = query.toLowerCase().replace(/^#/, '')
      list = list.filter(v =>
        (v.caption || '').toLowerCase().includes(q) ||
        (v.tags || []).some(t => t.toLowerCase().includes(q)) ||
        (state.users[v.userId]?.username || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [state.videos, state.following, tab, query, currentUser, state.users])

  return (
    <div className="md:px-6 px-0 py-0 md:py-4 max-w-2xl mx-auto h-[calc(100vh-3.5rem)] md:h-screen flex flex-col">
      <div className="px-4 md:px-0 pt-4 md:pt-0 pb-3 flex items-center gap-2 sticky top-0 z-10">
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {TABS.map(t => (
            <button key={t} className={`chip ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <button className="btn btn-ghost !py-1.5" onClick={() => setShowUpload(true)} disabled={!currentUser}><Icon.Plus s={16} /> Post</button>
        </div>
      </div>

      <div className="px-4 md:px-0 pb-3">
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"><Icon.Search s={18} /></div>
          <input className="input pl-10" placeholder="Search creators, sounds, #tags…"
                 value={query} onChange={e => setQuery(e.target.value)} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="card p-8 text-center max-w-md">
            <div className="text-3xl mb-2">📼</div>
            <h3 className="text-lg font-bold">No videos yet</h3>
            <p className="text-sm text-muted mt-1">The feed starts empty. Post the very first video — it&apos;ll appear here for everyone.</p>
            <button className="btn btn-primary mt-4" onClick={() => currentUser ? setShowUpload(true) : nav('/signin')}>
              <Icon.Plus s={18} /> {currentUser ? 'Upload a video' : 'Sign in to post'}
            </button>
          </div>
        </div>
      ) : (
        <div className="snap-feed flex-1 no-scrollbar">
          {filtered.map(v => <VideoItem key={v.id} video={v} />)}
        </div>
      )}

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </div>
  )
}

function VideoItem({ video }) {
  const { state, currentUser, dispatch, isFollowing } = useApp()
  const toast = useToast()
  const ref = useRef(null)
  const [paused, setPaused] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [comment, setComment] = useState('')

  const author = state.users[video.userId]
  const liked = currentUser && (video.likes || []).includes(currentUser.id)
  const saved = currentUser && (video.saves || []).includes(currentUser.id)

  // Autoplay when in view
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { el.play?.().catch(() => {}); setPaused(false) }
        else { el.pause?.() }
      })
    }, { threshold: 0.6 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  function togglePlay() {
    const el = ref.current
    if (!el) return
    if (el.paused) { el.play(); setPaused(false) } else { el.pause(); setPaused(true) }
  }

  function like() {
    if (!currentUser) return toast('Sign in to like')
    dispatch({ type: 'TOGGLE_LIKE_VIDEO', videoId: video.id })
  }
  function save() {
    if (!currentUser) return toast('Sign in to save')
    dispatch({ type: 'TOGGLE_SAVE_VIDEO', videoId: video.id })
  }
  function share() {
    dispatch({ type: 'SHARE_VIDEO', videoId: video.id })
    navigator.clipboard?.writeText(`${location.origin}/videos#${video.id}`).catch(()=>{})
    toast('Share link copied')
  }
  function follow() {
    if (!currentUser) return toast('Sign in to follow')
    dispatch({ type: 'TOGGLE_FOLLOW', userId: video.userId })
  }
  function postComment(e) {
    e?.preventDefault()
    if (!currentUser || !comment.trim()) return
    dispatch({ type: 'COMMENT_VIDEO', videoId: video.id, comment: { id: `cm_${Date.now().toString(36)}`, userId: currentUser.id, text: comment.trim(), createdAt: Date.now() } })
    setComment('')
  }

  return (
    <div className="snap-item h-[calc(100vh-9rem)] md:h-screen md:max-h-[calc(100vh-2rem)] relative bg-black md:rounded-2xl overflow-hidden md:my-2">
      {video.src ? (
        <video
          ref={ref}
          src={video.src}
          poster={video.cover}
          className="absolute inset-0 w-full h-full object-cover"
          loop muted playsInline onClick={togglePlay}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-white/80"
             style={{ background: 'linear-gradient(135deg, rgb(var(--accent) / 0.4), rgb(var(--accent2) / 0.4))' }}>
          <Icon.Video s={64} />
        </div>
      )}

      {paused && <button onClick={togglePlay} className="absolute inset-0 flex items-center justify-center text-white/90 text-5xl">▶</button>}

      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

      <div className="absolute bottom-4 left-4 right-20 text-white space-y-1.5">
        <Link to={`/profile/${author?.username}`} className="flex items-center gap-2">
          <Avatar user={author} size={36} />
          <span className="font-semibold flex items-center gap-1">@{author?.username}{author?.verified && <span className="text-blue-300 text-xs">✓</span>}</span>
          {currentUser && currentUser.id !== author?.id && (
            <button onClick={(e)=>{e.preventDefault(); follow()}} className="ml-2 text-xs px-2.5 py-1 rounded-full"
              style={{ background: isFollowing(author.id) ? 'rgba(255,255,255,0.18)' : 'rgb(var(--accent))' }}>
              {isFollowing(author.id) ? 'Following' : 'Follow'}
            </button>
          )}
        </Link>
        <div className="text-sm leading-snug">{video.caption}</div>
        {video.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {video.tags.map(t => <span key={t} className="text-xs opacity-90">#{t}</span>)}
          </div>
        )}
        {video.sound && <div className="text-xs opacity-80">🎵 {video.sound}</div>}
      </div>

      <div className="absolute right-3 bottom-4 flex flex-col items-center gap-3 text-white">
        <ActionButton onClick={like} icon={<Icon.Heart s={26} fill={liked} />} label={video.likes?.length || 0} active={liked} />
        <ActionButton onClick={() => setShowComments(true)} icon={<Icon.Chat s={26} />} label={video.comments?.length || 0} />
        <ActionButton onClick={share} icon={<Icon.Share s={26} />} label={video.shares || 0} />
        <ActionButton onClick={save} icon={<Icon.Bookmark s={26} fill={saved} />} label={saved ? 'Saved' : 'Save'} active={saved} />
        {currentUser?.id === video.userId && (
          <ActionButton onClick={() => { if (confirm('Delete this video?')) dispatch({ type: 'DELETE_VIDEO', videoId: video.id }) }}
                        icon={<Icon.Trash s={22} />} label="Delete" />
        )}
      </div>

      {showComments && (
        <div className="absolute inset-0 z-10 bg-black/70 flex items-end" onClick={() => setShowComments(false)}>
          <div className="w-full glass-strong rounded-t-2xl p-4 max-h-[70vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">{video.comments?.length || 0} comments</h3>
              <button className="p-1 rounded hover:bg-elevated" onClick={() => setShowComments(false)}><Icon.Close s={20} /></button>
            </div>
            <div className="flex-1 overflow-auto scroll-y space-y-2 pr-1">
              {(video.comments || []).length === 0 && <p className="text-sm text-muted text-center py-4">Be the first to comment.</p>}
              {(video.comments || []).map(c => (
                <div key={c.id} className="flex items-start gap-2">
                  <Avatar user={state.users[c.userId]} size={28} />
                  <div className="flex-1">
                    <div className="text-xs text-muted">@{state.users[c.userId]?.username}</div>
                    <div className="text-sm">{c.text}</div>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={postComment} className="flex gap-2 mt-3 pt-3 border-t border-border">
              <input className="input flex-1" placeholder={currentUser ? 'Add a comment…' : 'Sign in to comment'} value={comment}
                     onChange={e => setComment(e.target.value)} disabled={!currentUser} />
              <button className="btn btn-primary" disabled={!currentUser || !comment.trim()}><Icon.Send s={16} /></button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function ActionButton({ onClick, icon, label, active }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-0.5">
      <span className="w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md"
            style={{ background: active ? 'rgb(var(--accent) / 0.85)' : 'rgba(0,0,0,0.45)' }}>
        {icon}
      </span>
      <span className="text-[11px] opacity-90">{label}</span>
    </button>
  )
}

function UploadModal({ onClose }) {
  const { dispatch, currentUser } = useApp()
  const toast = useToast()
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [sound, setSound] = useState('')
  const [src, setSrc] = useState('')
  const [cover, setCover] = useState('')

  function handleFile(e, setter) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setter(reader.result)
    reader.readAsDataURL(file)
  }

  function submit(e) {
    e.preventDefault()
    if (!currentUser) return
    if (!caption.trim() && !src) return toast('Add a caption or video')
    dispatch({
      type: 'POST_VIDEO',
      video: {
        userId: currentUser.id,
        caption: caption.trim(),
        tags: tags.split(/[, ]+/).filter(Boolean).map(t => t.replace(/^#/, '')),
        sound: sound.trim(),
        src,
        cover,
      },
    })
    toast('Video posted!')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} className="card glass-strong w-full max-w-md p-6 space-y-3" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Upload a video</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-elevated"><Icon.Close s={20} /></button>
        </div>
        <label className="block">
          <span className="text-xs text-muted">Video file (optional)</span>
          <input type="file" accept="video/*" className="block w-full text-sm mt-1" onChange={e => handleFile(e, setSrc)} />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Cover image (optional)</span>
          <input type="file" accept="image/*" className="block w-full text-sm mt-1" onChange={e => handleFile(e, setCover)} />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Caption</span>
          <textarea className="input mt-1" rows="2" value={caption} onChange={e => setCaption(e.target.value)} placeholder="What's this about?" />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Tags</span>
          <input className="input mt-1" value={tags} onChange={e => setTags(e.target.value)} placeholder="fyp neon dance" />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Sound</span>
          <input className="input mt-1" value={sound} onChange={e => setSound(e.target.value)} placeholder="Original sound — you" />
        </label>
        <button type="submit" className="btn btn-primary w-full"><Icon.Send s={16} /> Post</button>
      </form>
    </div>
  )
}
