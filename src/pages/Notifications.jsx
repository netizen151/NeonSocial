import { useEffect } from 'react'
import { useApp } from '../state/AppState.jsx'
import Icon from '../components/Icons.jsx'

export default function Notifications() {
  const { state, currentUser, dispatch } = useApp()
  const list = state.notifications[currentUser?.id] || []

  useEffect(() => {
    if (currentUser) dispatch({ type: 'MARK_NOTIFICATIONS_READ', userId: currentUser.id })
  }, [currentUser, dispatch])

  return (
    <div className="px-4 md:px-8 py-6 max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Notifications</h1>
      {!currentUser ? (
        <div className="card p-6 text-center text-sm text-muted">Sign in to see notifications.</div>
      ) : list.length === 0 ? (
        <div className="card p-6 text-center text-sm text-muted">You&apos;re all caught up. New likes, follows, and replies will show up here.</div>
      ) : (
        <div className="card divide-y divide-border">
          {list.map(n => (
            <div key={n.id} className="p-3 flex items-start gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center"
                   style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>
                {iconFor(n.kind)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm">{n.text}</div>
                <div className="text-xs text-muted mt-0.5">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function iconFor(kind) {
  switch (kind) {
    case 'like': return <Icon.Heart s={14} fill />
    case 'follow': return <Icon.User s={14} />
    case 'message': return <Icon.Chat s={14} />
    case 'invite': return <Icon.Rooms s={14} />
    case 'story': return <Icon.Eye s={14} />
    case 'ai': return <Icon.AI s={14} />
    default: return <Icon.Bell s={14} />
  }
}
