import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppState.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icons.jsx'

export default function Home() {
  const { state, currentUser } = useApp()
  const nav = useNavigate()
  const trendingVideos = state.videos.slice(0, 4)
  const suggestedRooms = Object.values(state.rooms).filter(r => !r.isPrivate).slice(0, 4)
  const suggestedUsers = Object.values(state.users).filter(u => u.id !== state.currentUserId).slice(0, 6)
  const stories = state.stories.filter(s => s.expiresAt > Date.now()).slice(0, 8)

  // Live activity feed: combine recent messages, posts, stories
  const events = [
    ...Object.values(state.messages).flatMap(arr => arr.slice(-3).map(m => ({ kind: 'msg', ...m }))),
    ...state.videos.slice(0, 4).map(v => ({ kind: 'video', ...v })),
    ...state.stories.slice(0, 4).map(s => ({ kind: 'story', ...s })),
  ].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 8)

  return (
    <div className="px-4 md:px-8 py-6 max-w-6xl mx-auto space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden card glass-strong p-6 md:p-10">
        <div className="absolute inset-0 -z-10 opacity-60"
             style={{ background: 'radial-gradient(60% 80% at 30% 20%, rgb(var(--accent) / 0.30), transparent 60%), radial-gradient(60% 60% at 90% 80%, rgb(var(--accent2) / 0.25), transparent 60%)' }} />
        <div className="max-w-2xl">
          <div className="chip mb-3"><Icon.Sparkles s={14} /> A new kind of social</div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-[1.05]">
            Videos, Stories, AI & Rooms — <span className="gradient-text">all in one place.</span>
          </h1>
          <p className="text-muted mt-3 md:text-lg">
            NeonSocial blends the best of TikTok, Snapchat, ChatGPT, and Discord-style rooms into a single, premium dark-themed app.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => nav('/videos')}><Icon.Video s={18} /> Start Watching</button>
            <button className="btn btn-ghost" onClick={() => nav('/ai')}><Icon.AI s={18} /> Open AI Chat</button>
            <button className="btn btn-ghost" onClick={() => nav('/rooms')}><Icon.Rooms s={18} /> Join a Room</button>
            {!currentUser && <button className="btn btn-ghost" onClick={() => nav('/signin')}><Icon.User s={18} /> Create Account</button>}
          </div>
        </div>
      </section>

      {/* Active stories ribbon */}
      <section>
        <SectionTitle title="Stories" link="/stories" />
        {stories.length === 0 ? (
          <EmptyHint label="No stories yet — be the first to share one." cta="Post a story" onClick={() => nav('/stories')} />
        ) : (
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {stories.map(s => (
              <Link key={s.id} to="/stories" className="shrink-0 text-center">
                <Avatar user={state.users[s.userId]} size={64} ring />
                <div className="text-xs mt-1 max-w-[72px] truncate">@{state.users[s.userId]?.username || 'user'}</div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Trending videos */}
        <section className="md:col-span-2">
          <SectionTitle title="Trending" link="/videos" icon={<Icon.Trending s={18} />} />
          {trendingVideos.length === 0 ? (
            <EmptyHint label="Nothing's trending yet. Post the first video!" cta="Upload" onClick={() => nav('/videos')} />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {trendingVideos.map(v => (
                <Link key={v.id} to="/videos" className="card overflow-hidden hover:border-accent/50 transition group">
                  <div className="relative aspect-[9/16] bg-black/60">
                    {v.cover && <img src={v.cover} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />}
                    <div className="absolute bottom-2 left-2 right-2 text-xs text-white/90 line-clamp-2">{v.caption}</div>
                  </div>
                  <div className="p-2.5 flex items-center gap-2 text-xs">
                    <Avatar user={state.users[v.userId]} size={22} />
                    <span className="truncate">@{state.users[v.userId]?.username}</span>
                    <span className="ml-auto text-muted">♥ {v.likes?.length || 0}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Suggested users / rooms */}
        <aside className="space-y-6">
          <div>
            <SectionTitle title="Suggested users" />
            <div className="card p-3 space-y-2">
              {suggestedUsers.length === 0 ? (
                <p className="text-xs text-muted">No users yet.</p>
              ) : suggestedUsers.map(u => (
                <Link key={u.id} to={`/profile/${u.username}`} className="flex items-center gap-3 p-2 rounded-xl hover:bg-elevated">
                  <Avatar user={u} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate flex items-center gap-1">{u.displayName}{u.verified && <span className="text-blue-400 text-xs">✓</span>}</div>
                    <div className="text-xs text-muted truncate">@{u.username}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <SectionTitle title="Rooms" link="/rooms" />
            <div className="card p-3 space-y-2">
              {suggestedRooms.length === 0 ? (
                <p className="text-xs text-muted">No rooms yet. <Link to="/rooms" className="underline">Create one</Link>.</p>
              ) : suggestedRooms.map(r => (
                <Link key={r.id} to={`/rooms/${r.id}`} className="flex items-center gap-3 p-2 rounded-xl hover:bg-elevated">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold"
                       style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>#</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{r.name}</div>
                    <div className="text-xs text-muted truncate">{r.category} · {r.members.length} members</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <SectionTitle title="Live activity" />
            <div className="card p-3 space-y-2 max-h-72 overflow-auto scroll-y">
              {events.length === 0 ? (
                <p className="text-xs text-muted">Waiting for activity… post something!</p>
              ) : events.map((e, i) => (
                <div key={i} className="text-xs text-muted flex items-start gap-2">
                  <span className="mt-0.5"
                    style={{ color: 'rgb(var(--accent))' }}>•</span>
                  <span className="flex-1">
                    {e.kind === 'msg' && <>@{state.users[e.userId]?.username || 'user'} sent a message</>}
                    {e.kind === 'video' && <>@{state.users[e.userId]?.username || 'user'} posted a video</>}
                    {e.kind === 'story' && <>@{state.users[e.userId]?.username || 'user'} added to their story</>}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function SectionTitle({ title, link, icon }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-lg font-bold flex items-center gap-2">{icon}{title}</h2>
      {link && <Link to={link} className="text-xs text-muted hover:text-text">See all →</Link>}
    </div>
  )
}

function EmptyHint({ label, cta, onClick }) {
  return (
    <div className="card p-6 text-center">
      <p className="text-sm text-muted">{label}</p>
      {cta && <button className="btn btn-ghost mt-3" onClick={onClick}><Icon.Plus s={16} />{cta}</button>}
    </div>
  )
}
