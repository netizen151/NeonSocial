import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp, useToast } from '../state/AppState.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icons.jsx'

export default function Profile() {
  const { username } = useParams()
  const { state, currentUser, dispatch, isFollowing } = useApp()
  const nav = useNavigate()
  const user = username
    ? Object.values(state.users).find(u => u.username.toLowerCase() === username.toLowerCase())
    : currentUser

  const [editing, setEditing] = useState(false)
  const [tab, setTab] = useState('videos')

  if (!user) {
    if (!username && !currentUser) {
      return (
        <div className="px-6 py-10 text-center max-w-md mx-auto">
          <p className="text-muted">Sign in to view your profile.</p>
          <button className="btn btn-primary mt-3" onClick={() => nav('/signin')}>Sign in</button>
        </div>
      )
    }
    return <div className="px-6 py-10 text-center text-muted">User not found.</div>
  }

  const isMe = currentUser?.id === user.id
  const myVideos = state.videos.filter(v => v.userId === user.id)
  const savedVideos = state.videos.filter(v => (v.saves || []).includes(user.id))
  const myStories = state.stories.filter(s => s.userId === user.id)
  const myRooms = Object.values(state.rooms).filter(r => r.ownerId === user.id)
  const followers = Object.entries(state.following).filter(([_, list]) => list.includes(user.id)).length
  const followingCount = (state.following[user.id] || []).length

  return (
    <div className="px-4 md:px-8 py-6 max-w-5xl mx-auto space-y-6">
      <div className="card overflow-hidden">
        <div className="h-32 md:h-40" style={{ background: 'linear-gradient(135deg, rgb(var(--accent) / 0.6), rgb(var(--accent2) / 0.6))' }} />
        <div className="p-5 -mt-12 relative">
          <div className="flex items-end gap-4 flex-wrap">
            <div className="ring-4 ring-bg rounded-full">
              <Avatar user={user} size={88} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-bold">{user.displayName}</h1>
                {user.verified && <span className="chip !py-0.5"><Icon.Sparkles s={12} /> Verified</span>}
                {user.official && <span className="chip !py-0.5">Official</span>}
              </div>
              <div className="text-muted text-sm">@{user.username}</div>
              <p className="text-sm mt-2 max-w-xl">{user.bio || (isMe ? 'Add a bio in Edit profile.' : '')}</p>
              <div className="text-sm text-muted mt-2 flex gap-4">
                <span><b className="text-text">{followers}</b> followers</span>
                <span><b className="text-text">{followingCount}</b> following</span>
                <span><b className="text-text">{myVideos.length}</b> videos</span>
              </div>
            </div>
            <div className="flex gap-2">
              {isMe ? (
                <>
                  <button className="btn btn-ghost" onClick={() => setEditing(true)}><Icon.Edit s={16} /> Edit profile</button>
                  <button className="btn btn-ghost" onClick={() => { dispatch({ type: 'SIGN_OUT' }); nav('/') }}><Icon.Logout s={16} /> Sign out</button>
                </>
              ) : (
                <>
                  <button className="btn btn-primary" onClick={() => {
                    if (!currentUser) return nav('/signin')
                    dispatch({ type: 'TOGGLE_FOLLOW', userId: user.id })
                  }}>
                    {isFollowing(user.id) ? 'Following' : 'Follow'}
                  </button>
                  <button className="btn btn-ghost"><Icon.Chat s={16} /> Message</button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'videos', label: 'Videos', count: myVideos.length },
          { id: 'saved', label: 'Saved', count: savedVideos.length },
          { id: 'stories', label: 'Stories', count: myStories.length },
          { id: 'rooms', label: 'Rooms', count: myRooms.length },
        ].map(t => (
          <button key={t.id} className={`chip ${tab===t.id?'active':''}`} onClick={() => setTab(t.id)}>{t.label} <span className="opacity-60">{t.count}</span></button>
        ))}
      </div>

      {tab === 'videos' && (
        <Grid items={myVideos} render={v => (
          <div className="card overflow-hidden aspect-[9/16] relative bg-black/40">
            {v.cover && <img src={v.cover} alt="" className="w-full h-full object-cover opacity-90" />}
            <div className="absolute bottom-2 left-2 right-2 text-xs text-white line-clamp-2">{v.caption}</div>
            <div className="absolute top-2 right-2 chip !py-0 !text-[10px]"><Icon.Heart s={10} fill /> {v.likes?.length || 0}</div>
          </div>
        )} empty="No videos yet." />
      )}
      {tab === 'saved' && (
        <Grid items={savedVideos} render={v => (
          <div className="card overflow-hidden aspect-[9/16] relative bg-black/40">
            {v.cover && <img src={v.cover} alt="" className="w-full h-full object-cover opacity-90" />}
            <div className="absolute bottom-2 left-2 right-2 text-xs text-white line-clamp-2">{v.caption}</div>
          </div>
        )} empty="No saved videos." />
      )}
      {tab === 'stories' && (
        <Grid items={myStories} render={s => (
          <div className="card overflow-hidden aspect-[9/16] relative bg-black/40">
            {s.media && (s.mediaType?.startsWith('video') ? <video src={s.media} className="w-full h-full object-cover" muted /> : <img src={s.media} alt="" className="w-full h-full object-cover" />)}
            <div className="absolute bottom-2 left-2 right-2 text-xs text-white line-clamp-2">{s.caption}</div>
          </div>
        )} empty="No stories." />
      )}
      {tab === 'rooms' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {myRooms.length === 0 && <div className="text-sm text-muted">No rooms owned.</div>}
          {myRooms.map(r => (
            <button key={r.id} className="card p-3 flex items-center gap-3 text-left" onClick={() => nav(`/rooms/${r.id}`)}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                   style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>#</div>
              <div className="min-w-0">
                <div className="font-semibold truncate">{r.name}</div>
                <div className="text-xs text-muted">{r.members.length} members</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {editing && <EditModal onClose={() => setEditing(false)} />}
    </div>
  )
}

function Grid({ items, render, empty }) {
  if (!items?.length) return <div className="card p-6 text-center text-sm text-muted">{empty}</div>
  return <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">{items.map((it, i) => <div key={it.id || i}>{render(it)}</div>)}</div>
}

function EditModal({ onClose }) {
  const { currentUser, dispatch } = useApp()
  const toast = useToast()
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '')
  const [bio, setBio] = useState(currentUser?.bio || '')
  const [avatar, setAvatar] = useState(currentUser?.avatar || '')
  function handleFile(e) {
    const f = e.target.files?.[0]; if (!f) return
    const r = new FileReader(); r.onload = () => setAvatar(r.result); r.readAsDataURL(f)
  }
  function save(e) {
    e.preventDefault()
    dispatch({ type: 'UPDATE_PROFILE', patch: { displayName, bio, avatar } })
    toast('Profile updated')
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={save} className="card glass-strong w-full max-w-md p-6 space-y-3" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Edit profile</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-elevated"><Icon.Close s={20} /></button>
        </div>
        <label className="block">
          <span className="text-xs text-muted">Profile picture</span>
          <input type="file" accept="image/*" className="block w-full text-sm mt-1" onChange={handleFile} />
          {avatar && <img src={avatar} alt="" className="mt-2 w-20 h-20 rounded-full object-cover" />}
        </label>
        <label className="block">
          <span className="text-xs text-muted">Display name</span>
          <input className="input mt-1" value={displayName} onChange={e => setDisplayName(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-xs text-muted">Bio</span>
          <textarea className="input mt-1" rows="3" value={bio} onChange={e => setBio(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-primary w-full">Save</button>
      </form>
    </div>
  )
}
