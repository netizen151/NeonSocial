import { useNavigate } from 'react-router-dom'
import { useApp, useToast } from '../state/AppState.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icons.jsx'

export default function Admin() {
  const { state, currentUser, isAdmin, dispatch } = useApp()
  const toast = useToast()
  const nav = useNavigate()

  if (!isAdmin()) {
    return (
      <div className="px-6 py-10 text-center max-w-md mx-auto">
        <Icon.Shield s={32} />
        <h1 className="text-xl font-bold mt-2">Admin only</h1>
        <p className="text-muted text-sm mt-1">This dashboard is only visible to the Official Creator Account.</p>
        <button className="btn btn-primary mt-4" onClick={() => nav('/')}>Back home</button>
      </div>
    )
  }

  const users = Object.values(state.users)
  const rooms = Object.values(state.rooms)
  const totalMessages = Object.values(state.messages).reduce((a, m) => a + m.length, 0)

  return (
    <div className="px-4 md:px-8 py-6 max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Icon.Shield s={22} /> Admin dashboard</h1>
          <p className="text-muted text-sm">Welcome, @{currentUser?.username}.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Users" value={users.length} />
        <Stat label="Rooms" value={rooms.length} />
        <Stat label="Videos" value={state.videos.length} />
        <Stat label="Stories" value={state.stories.length} />
        <Stat label="Messages" value={totalMessages} />
      </div>

      <section className="card p-4">
        <h2 className="font-bold mb-2">Reports ({state.reports.filter(r=>r.status==='open').length} open)</h2>
        {state.reports.length === 0 ? (
          <p className="text-sm text-muted">No reports yet.</p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-auto scroll-y">
            {state.reports.map(r => (
              <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg bg-elevated/50">
                <span className="chip !text-[10px]">{r.type}</span>
                <span className="text-sm flex-1 truncate">{r.reason}</span>
                <span className={`chip !text-[10px] ${r.status==='open'?'!bg-red-500/20 !text-red-300':''}`}>{r.status}</span>
                {r.status === 'open' && <button className="btn btn-ghost !py-1 !text-xs" onClick={() => dispatch({ type:'RESOLVE_REPORT', reportId: r.id })}>Resolve</button>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-bold mb-2">Users</h2>
        {users.length === 0 ? (
          <p className="text-sm text-muted">No users.</p>
        ) : (
          <div className="space-y-1 max-h-72 overflow-auto scroll-y">
            {users.map(u => (
              <div key={u.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-elevated">
                <Avatar user={u} size={28} />
                <div className="text-sm min-w-0 flex-1">
                  <div className="truncate flex items-center gap-1.5">
                    {u.displayName}
                    {u.verified && <span className="text-blue-400 text-xs">✓</span>}
                    {u.official && <span className="chip !text-[10px] !py-0">Official</span>}
                  </div>
                  <div className="text-xs text-muted truncate">@{u.username}</div>
                </div>
                <button className="btn btn-ghost !py-1 !text-xs" onClick={() => nav(`/profile/${u.username}`)}>View</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-bold mb-2">Rooms</h2>
        {rooms.length === 0 ? (
          <p className="text-sm text-muted">No rooms.</p>
        ) : (
          <div className="space-y-1 max-h-72 overflow-auto scroll-y">
            {rooms.map(r => (
              <div key={r.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-elevated">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-xs"
                     style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>#</div>
                <div className="text-sm min-w-0 flex-1">
                  <div className="truncate">{r.name}</div>
                  <div className="text-xs text-muted truncate">{r.category} · {r.members.length} members</div>
                </div>
                <button className="btn btn-ghost !py-1 !text-xs" onClick={() => nav(`/rooms/${r.id}`)}>Open</button>
                <button className="btn btn-ghost !py-1 !text-xs text-red-400" onClick={() => { if (confirm('Delete room?')) dispatch({ type: 'DELETE_ROOM', roomId: r.id }) }}>Delete</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-bold mb-2">Featured content</h2>
        <p className="text-sm text-muted">Promote a video, room, or story to the top of the home page. (UI placeholder — wire up via your future backend.)</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <button className="btn btn-ghost"><Icon.Sparkles s={14} /> Pick featured video</button>
          <button className="btn btn-ghost"><Icon.Rooms s={14} /> Pick featured room</button>
          <button className="btn btn-ghost"><Icon.Story s={14} /> Pick featured story</button>
        </div>
      </section>

      <section className="card p-4 border-red-400/30">
        <h2 className="font-bold text-red-400">Danger</h2>
        <p className="text-sm text-muted mb-3">Wipe everything stored on this device.</p>
        <button className="btn btn-ghost text-red-400 border border-red-400/40" onClick={() => { if (confirm('Wipe all data?')) { dispatch({ type:'RESET_ALL' }); toast('Wiped') } }}>
          <Icon.Trash s={16} /> Reset all data
        </button>
      </section>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="card p-4">
      <div className="text-3xl font-extrabold gradient-text">{value}</div>
      <div className="text-xs text-muted mt-1 uppercase tracking-wide">{label}</div>
    </div>
  )
}
