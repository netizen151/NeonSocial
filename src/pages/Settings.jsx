import { useApp, useToast } from '../state/AppState.jsx'
import Icon from '../components/Icons.jsx'

const THEMES = [
  { id: 'neon',     label: 'Neon (default)' },
  { id: 'amber',    label: 'Amber' },
  { id: 'cherry',   label: 'Cherry blossom' },
  { id: 'mono',     label: 'Monochrome' },
  { id: 'sunset',   label: 'Sunset' },
  { id: 'midnight', label: 'Midnight' },
  { id: 'autumn',   label: 'Autumn' },
  { id: 'forest',   label: 'Forest' },
  { id: 'space',    label: 'Space' },
  { id: 'mars',     label: 'Mars' },
  { id: 'jupiter',  label: 'Jupiter' },
]

export default function Settings() {
  const { state, dispatch } = useApp()
  const toast = useToast()

  function reset() {
    if (!confirm('Reset all local NeonSocial data? This deletes accounts, rooms, videos, stories, and chats on this device.')) return
    dispatch({ type: 'RESET_ALL' })
    toast('Reset complete')
  }

  return (
    <div className="px-4 md:px-8 py-6 max-w-3xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="card p-5">
        <h2 className="font-bold mb-1">Appearance</h2>
        <p className="text-sm text-muted mb-3">Pick a theme. Each one ships with its own animated background.</p>
        <div className="flex flex-wrap gap-2 mb-4">
          <button className={`chip ${state.ui.mode==='dark'?'active':''}`} onClick={() => dispatch({type:'SET_MODE', mode:'dark'})}><Icon.Moon s={14} /> Dark</button>
          <button className={`chip ${state.ui.mode==='light'?'active':''}`} onClick={() => dispatch({type:'SET_MODE', mode:'light'})}><Icon.Sun s={14} /> Light</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {THEMES.map(t => (
            <button key={t.id}
              onClick={() => dispatch({ type:'SET_THEME', theme: t.id })}
              className={`card p-3 text-left hover:border-accent/50 transition relative overflow-hidden ${state.ui.theme === t.id ? 'border-accent ring-2 ring-accent/40' : ''}`}>
              <ThemeSwatch theme={t.id} />
              <div className="text-sm font-semibold mt-2">{t.label}</div>
              {state.ui.theme === t.id && <div className="absolute top-2 right-2 text-xs">✓</div>}
            </button>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-bold">Privacy</h2>
        <p className="text-sm text-muted">All data lives in your browser&apos;s localStorage in this prototype. No data leaves your device.</p>
      </section>

      <section className="card p-5">
        <h2 className="font-bold">Notifications</h2>
        <ToggleRow label="New likes" />
        <ToggleRow label="New followers" />
        <ToggleRow label="New messages" />
        <ToggleRow label="Room invites" />
        <ToggleRow label="Trending alerts" defaultOn={false} />
      </section>

      <section className="card p-5 border-red-400/30">
        <h2 className="font-bold text-red-400">Danger zone</h2>
        <p className="text-sm text-muted mb-3">Reset everything stored locally on this device.</p>
        <button className="btn btn-ghost border border-red-400/40 text-red-400" onClick={reset}><Icon.Trash s={16} /> Reset all data</button>
      </section>
    </div>
  )
}

function ThemeSwatch({ theme }) {
  const fakeData = { 'data-theme': theme }
  return (
    <div {...fakeData} className="h-12 rounded-lg overflow-hidden relative" style={{ background: 'rgb(var(--bg))', boxShadow: 'inset 0 0 0 1px rgb(var(--border))' }}>
      <span className="absolute inset-0" style={{ background: 'var(--bg-anim)' }} />
      <span className="absolute right-2 top-2 w-3 h-3 rounded-full" style={{ background: 'rgb(var(--accent))' }} />
      <span className="absolute right-6 top-3 w-2 h-2 rounded-full" style={{ background: 'rgb(var(--accent2))' }} />
    </div>
  )
}

function ToggleRow({ label, defaultOn = true }) {
  return (
    <label className="flex items-center justify-between py-2 border-b border-border/60 last:border-0">
      <span className="text-sm">{label}</span>
      <input type="checkbox" defaultChecked={defaultOn} className="accent-[rgb(var(--accent))] scale-110" />
    </label>
  )
}
