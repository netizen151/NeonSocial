import { useNavigate } from 'react-router-dom'
import { useApp } from '../state/AppState.jsx'

export default function Welcome() {
  const { dispatch, currentUser } = useApp()
  const nav = useNavigate()
  const close = () => dispatch({ type: 'SET_WELCOME_SHOWN', value: true })
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 md:p-8 bg-black/60 backdrop-blur-sm">
      <div className="glass-strong card max-w-xl w-full p-6 md:p-8 animate-[fadeIn_300ms_ease]">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
               style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--accent2)))' }}>
            NS
          </div>
          <div>
            <h2 className="text-xl font-bold">Welcome to <span className="gradient-text">NeonSocial</span></h2>
            <p className="text-sm text-muted">Videos · Stories · AI · Rooms — all in one premium place.</p>
          </div>
        </div>
        <ul className="text-sm text-muted space-y-1.5 my-4 list-disc pl-5">
          <li>Swipe through a TikTok-style For-You feed.</li>
          <li>Post 24h disappearing Snap-style stories.</li>
          <li>Brainstorm with the built-in AI assistant.</li>
          <li>Spin up community rooms and chat in real time.</li>
        </ul>
        <div className="flex flex-wrap gap-2 mt-5">
          {currentUser ? (
            <button className="btn btn-primary" onClick={close}>Let&apos;s go</button>
          ) : (
            <>
              <button className="btn btn-primary" onClick={() => { close(); nav('/signin') }}>Create account</button>
              <button className="btn btn-ghost" onClick={close}>Browse first</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
