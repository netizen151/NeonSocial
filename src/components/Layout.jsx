import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Avatar from './Avatar.jsx'
import Icon from './Icons.jsx'
import { useApp } from '../state/AppState.jsx'

const NAV = [
  { to: '/', label: 'Home', Icon: Icon.Home },
  { to: '/videos', label: 'Videos', Icon: Icon.Video },
  { to: '/stories', label: 'Stories', Icon: Icon.Story },
  { to: '/ai', label: 'AI Chat', Icon: Icon.AI },
  { to: '/rooms', label: 'Rooms', Icon: Icon.Rooms },
  { to: '/search', label: 'Search', Icon: Icon.Search },
  { to: '/notifications', label: 'Alerts', Icon: Icon.Bell },
  { to: '/profile', label: 'Profile', Icon: Icon.User },
  { to: '/settings', label: 'Settings', Icon: Icon.Settings },
]

export default function Layout() {
  const { state, currentUser, isAdmin } = useApp()
  const nav = useNavigate()
  const loc = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  useEffect(() => { setMobileOpen(false) }, [loc.pathname])

  const unread = (state.notifications[state.currentUserId] || []).filter(n => !n.read).length

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="desktop-only sticky top-0 h-screen w-64 shrink-0 p-3 flex flex-col gap-2 border-r border-border">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold"
               style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>NS</div>
          <div className="font-bold tracking-tight text-lg">Neon<span className="gradient-text">Social</span></div>
        </div>
        <nav className="flex flex-col gap-1 mt-2">
          {NAV.map(({ to, label, Icon: I }) => (
            <NavLink key={to} to={to} end={to==='/'} className={({isActive}) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition relative ${isActive ? 'bg-elevated text-text shadow-soft' : 'text-muted hover:bg-elevated/60 hover:text-text'}`
            }>
              <I s={20} />
              <span>{label}</span>
              {to === '/notifications' && unread > 0 && (
                <span className="ml-auto rounded-full text-[10px] font-bold px-2 py-0.5"
                      style={{ background: 'rgb(var(--accent))', color: 'white' }}>{unread}</span>
              )}
            </NavLink>
          ))}
          {isAdmin() && (
            <NavLink to="/admin" className={({isActive}) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${isActive ? 'bg-elevated text-text' : 'text-muted hover:bg-elevated/60 hover:text-text'}`
            }>
              <Icon.Shield s={20} />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>

        <div className="mt-auto">
          {currentUser ? (
            <button onClick={() => nav('/profile')} className="w-full flex items-center gap-3 p-2 rounded-xl bg-elevated/50 hover:bg-elevated">
              <Avatar user={currentUser} size={36} />
              <div className="text-left min-w-0 flex-1">
                <div className="text-sm font-semibold truncate flex items-center gap-1">
                  {currentUser.displayName}
                  {currentUser.verified && <span className="text-blue-400 text-xs">✓</span>}
                </div>
                <div className="text-xs text-muted truncate">@{currentUser.username}</div>
              </div>
            </button>
          ) : (
            <button onClick={() => nav('/signin')} className="btn btn-primary w-full">Sign in</button>
          )}
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="mobile-only fixed top-0 left-0 right-0 z-40 glass-strong px-3 py-2.5 flex items-center justify-between">
        <button className="p-2 rounded-lg hover:bg-elevated" onClick={() => setMobileOpen(v => !v)} aria-label="Menu">
          <Icon.Menu s={22} />
        </button>
        <div className="font-bold tracking-tight">Neon<span className="gradient-text">Social</span></div>
        <button className="p-2 rounded-lg hover:bg-elevated relative" onClick={() => nav('/notifications')} aria-label="Notifications">
          <Icon.Bell s={22} />
          {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: 'rgb(var(--accent))' }} />}
        </button>
      </header>

      {mobileOpen && (
        <div className="mobile-only fixed inset-0 z-50 bg-black/60" onClick={() => setMobileOpen(false)}>
          <div className="absolute left-0 top-0 bottom-0 w-72 glass-strong p-3 flex flex-col gap-1" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="font-bold">Menu</div>
              <button onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-elevated"><Icon.Close s={20} /></button>
            </div>
            {NAV.map(({ to, label, Icon: I }) => (
              <NavLink key={to} to={to} end={to==='/'} className={({isActive}) =>
                `flex items-center gap-3 px-3 py-3 rounded-xl text-sm ${isActive ? 'bg-elevated text-text' : 'text-muted'}`
              }>
                <I s={20} /><span>{label}</span>
              </NavLink>
            ))}
            {isAdmin() && (
              <NavLink to="/admin" className={({isActive}) => `flex items-center gap-3 px-3 py-3 rounded-xl text-sm ${isActive ? 'bg-elevated text-text' : 'text-muted'}`}>
                <Icon.Shield s={20} /><span>Admin</span>
              </NavLink>
            )}
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 min-w-0 pb-20 md:pb-0 md:pt-0 pt-12">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="mobile-only fixed bottom-0 left-0 right-0 z-40 glass-strong border-t border-border px-2 py-2 grid grid-cols-5 gap-1">
        {[
          { to: '/', label: 'Home', Icon: Icon.Home },
          { to: '/videos', label: 'Videos', Icon: Icon.Video },
          { to: '/ai', label: 'AI', Icon: Icon.AI },
          { to: '/rooms', label: 'Rooms', Icon: Icon.Rooms },
          { to: '/profile', label: 'Profile', Icon: Icon.User },
        ].map(({ to, label, Icon: I }) => (
          <NavLink key={to} to={to} end={to==='/'} className={({isActive}) =>
            `flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] ${isActive ? 'text-text bg-elevated/60' : 'text-muted'}`
          }>
            <I s={22} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
