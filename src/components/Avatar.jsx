export default function Avatar({ user, size = 36, ring = false }) {
  if (!user) {
    return <div className="rounded-full bg-elevated border border-border" style={{ width: size, height: size }} />
  }
  const initials = (user.displayName || user.username || '?').slice(0, 1).toUpperCase()
  const inner = (
    <div
      className="rounded-full flex items-center justify-center text-white font-semibold relative"
      style={{
        width: size,
        height: size,
        background: user.avatar
          ? `center/cover url(${user.avatar})`
          : `linear-gradient(135deg, ${user.avatarColor || '#a855f7'}, rgb(var(--accent2)))`,
        fontSize: size * 0.42,
      }}
      title={user.displayName}
    >
      {!user.avatar && initials}
      {user.verified && (
        <span
          className="absolute -bottom-0.5 -right-0.5 rounded-full bg-blue-500 text-white flex items-center justify-center"
          style={{ width: size * 0.36, height: size * 0.36, fontSize: size * 0.22 }}
          title="Verified"
        >✓</span>
      )}
    </div>
  )
  if (ring) return <div className="story-ring inline-block">{inner}</div>
  return inner
}
