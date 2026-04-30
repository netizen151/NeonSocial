import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp, OFFICIAL_USERNAME, useToast } from '../state/AppState.jsx'
import Icon from '../components/Icons.jsx'

export default function SignIn() {
  const { state, dispatch } = useApp()
  const nav = useNavigate()
  const toast = useToast()
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')

  const taken = Object.values(state.users).some(u => u.username.toLowerCase() === username.toLowerCase())
  const isOfficialClaim = username.toLowerCase() === OFFICIAL_USERNAME && !state.users.official.claimed
  const valid = /^[a-z0-9_.]{3,20}$/i.test(username)

  function submit(e) {
    e.preventDefault()
    if (!valid) return toast('Username must be 3–20 letters/numbers/_ /. ')
    if (taken && !isOfficialClaim) return toast('Username already taken')
    dispatch({
      type: 'SIGN_UP',
      username: username.trim(),
      displayName: displayName.trim() || username.trim(),
      claimOfficial: isOfficialClaim,
    })
    toast(isOfficialClaim ? 'Welcome back, Creator!' : 'Account created')
    nav('/')
  }

  function quickSignIn(uid) {
    dispatch({ type: 'SIGN_IN_AS', userId: uid })
    nav('/')
  }

  const otherUsers = Object.values(state.users).filter(u => u.id !== 'official' || state.users.official.createdAt > 0 || state.currentUserId === u.id)

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="glass-strong card max-w-md w-full p-7">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-lg"
               style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>NS</div>
          <div>
            <h1 className="text-2xl font-bold">Join <span className="gradient-text">NeonSocial</span></h1>
            <p className="text-sm text-muted">Pick a username to get started.</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-xs text-muted uppercase tracking-wide">Username</span>
            <input className="input mt-1" placeholder="yourname" value={username}
              onChange={e => setUsername(e.target.value.replace(/\s/g, ''))} autoFocus />
            {username && !valid && <p className="text-xs text-red-400 mt-1">3–20 chars, letters/numbers/_/.</p>}
            {valid && taken && !isOfficialClaim && <p className="text-xs text-red-400 mt-1">Already taken.</p>}
            {valid && isOfficialClaim && <p className="text-xs mt-1" style={{color:'rgb(var(--accent2))'}}>You&apos;re claiming the Official Creator account ✓</p>}
          </label>
          <label className="block">
            <span className="text-xs text-muted uppercase tracking-wide">Display name <span className="opacity-60">(optional)</span></span>
            <input className="input mt-1" placeholder="Your name" value={displayName} onChange={e => setDisplayName(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary w-full mt-2"><Icon.Sparkles s={18} /> Create account</button>
        </form>

        {otherUsers.length > 1 && (
          <div className="mt-6">
            <div className="text-xs text-muted uppercase tracking-wide mb-2">Quick switch</div>
            <div className="flex flex-wrap gap-2">
              {otherUsers.map(u => (
                <button key={u.id} className="chip" onClick={() => quickSignIn(u.id)}>
                  @{u.username}{u.verified && ' ✓'}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs text-muted mt-6">
          No password is required for this prototype — accounts are stored locally on this device.
          Your username <span className="text-text">@{OFFICIAL_USERNAME}</span> is reserved for the verified Official Creator Account.
        </p>
      </div>
    </div>
  )
}
