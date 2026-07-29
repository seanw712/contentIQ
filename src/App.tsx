import { useEffect, useRef, useState } from 'react'
import { StoreProvider, useStore } from './state/store'
import Dashboard from './pages/Dashboard'
import Session from './pages/Session'
import Progress from './pages/Progress'
import Science from './pages/Science'
import Settings from './pages/Settings'
import Onboarding from './pages/Onboarding'

type View = 'today' | 'progress' | 'science' | 'settings' | 'session'

const NAV: { view: View; label: string }[] = [
  { view: 'today', label: 'Today' },
  { view: 'progress', label: 'Progress' },
  { view: 'science', label: 'Science' },
  { view: 'settings', label: 'Settings' },
]

function Shell() {
  const { data, completeOnboarding } = useStore()
  const [view, setView] = useState<View>('today')
  const bgRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', data.settings.reducedMotion)
  }, [data.settings.reducedMotion])

  // While onboarding is open, the app behind it must be truly inaccessible
  // (keyboard focus and assistive tech), not just visually blurred
  useEffect(() => {
    if (bgRef.current) bgRef.current.inert = !data.onboarded
  }, [data.onboarded])

  // Full-focus mode during a session: nav recedes entirely
  if (view === 'session') {
    return (
      <main className="mx-auto min-h-dvh w-full max-w-5xl px-4 py-8 sm:px-8">
        <Session onExit={() => setView('today')} />
      </main>
    )
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-5xl px-4 pb-16 sm:px-8">
      {!data.onboarded && <Onboarding onDone={completeOnboarding} />}

      <div ref={bgRef}>
      <nav className="sticky top-0 z-40 -mx-4 mb-8 flex items-center justify-between gap-4 bg-ink-900/70 px-4 py-4 backdrop-blur-xl sm:-mx-8 sm:px-8">
        <button onClick={() => setView('today')} className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-iris-400 to-sky-400 font-display text-sm font-bold text-white">
            S
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-fg">SpanLab</span>
        </button>
        <div className="flex items-center gap-1 rounded-2xl border border-white/8 bg-white/[0.04] p-1">
          {NAV.map((n) => (
            <button
              key={n.view}
              onClick={() => setView(n.view)}
              className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all sm:px-4 ${
                view === n.view ? 'bg-white/10 text-fg shadow-sm' : 'text-fg-mute hover:text-fg'
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>
      </nav>

      <main>
        {view === 'today' && <Dashboard onStartSession={() => setView('session')} />}
        {view === 'progress' && <Progress />}
        {view === 'science' && <Science />}
        {view === 'settings' && <Settings />}
      </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
