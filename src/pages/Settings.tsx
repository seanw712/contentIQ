import { useState } from 'react'
import { useStore } from '../state/store'
import { exportJSON } from '../lib/storage'
import { estimateSessionMinutes } from '../lib/registry'

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-medium text-fg">{label}</p>
        {sub && <p className="mt-0.5 max-w-md text-xs text-fg-mute">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 rounded-full transition-colors ${on ? 'bg-iris-500' : 'bg-white/10'}`}
    >
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? 'left-6' : 'left-1'}`}
      />
    </button>
  )
}

function Stepper({
  value,
  min,
  max,
  onChange,
  label,
  format = (v: number) => String(v),
}: {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
  label: string
  format?: (v: number) => string
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
        className="h-9 w-9 rounded-xl border border-white/10 text-fg transition-colors hover:bg-white/5 disabled:opacity-30"
      >
        −
      </button>
      <span aria-live="polite" className="min-w-16 text-center font-display text-base font-semibold text-fg">
        {format(value)}
      </span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
        className="h-9 w-9 rounded-xl border border-white/10 text-fg transition-colors hover:bg-white/5 disabled:opacity-30"
      >
        +
      </button>
    </div>
  )
}

export default function Settings() {
  const { data, updateSettings, resetAll } = useStore()
  const s = data.settings
  const [confirmReset, setConfirmReset] = useState(false)

  const download = () => {
    const blob = new Blob([exportJSON(data)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `spanlab-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="animate-rise mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-fg">Settings</h1>
        <p className="mt-1 text-sm text-fg-mute">Your program, your pace — autonomy improves adherence.</p>
      </header>

      <section className="panel divide-y divide-white/5 px-6">
        <Row label="Sound" sub="Spoken letters and digits, quiet feedback tones. Tasks stay fully playable on screen without it.">
          <Toggle label="Sound" on={s.soundEnabled} onChange={(v) => updateSettings({ soundEnabled: v })} />
        </Row>
        <Row
          label="Session length"
          sub="Exercises per session. Evidence favors ~15–25 focused minutes — more isn't better."
        >
          <Stepper
            label="session length"
            value={s.blocksPerSession}
            min={3}
            max={8}
            onChange={(v) => updateSettings({ blocksPerSession: v })}
            format={(v) => `${v} · ~${estimateSessionMinutes(v)}m`}
          />
        </Row>
        <Row label="Weekly goal" sub="Sessions per week. Spacing beats cramming — 3–5 is the evidence-aligned range.">
          <Stepper label="weekly goal" value={s.weeklyGoal} min={2} max={7} onChange={(v) => updateSettings({ weeklyGoal: v })} />
        </Row>
        <Row label="Program length" sub="Most trials run 5–8 weeks (~20–25 sessions total).">
          <Stepper
            label="program length"
            value={s.programWeeks}
            min={4}
            max={10}
            onChange={(v) => updateSettings({ programWeeks: v })}
            format={(v) => `${v} weeks`}
          />
        </Row>
        <Row label="Reduce motion" sub="Minimizes animations throughout the app.">
          <Toggle label="Reduce motion" on={s.reducedMotion} onChange={(v) => updateSettings({ reducedMotion: v })} />
        </Row>
      </section>

      <section className="panel divide-y divide-white/5 px-6">
        <Row label="Export your data" sub="All training data lives in this browser — nothing is sent anywhere. Download it as JSON.">
          <button
            onClick={download}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-fg transition-colors hover:bg-white/5"
          >
            Download
          </button>
        </Row>
        <Row
          label="Reset everything"
          sub={confirmReset ? 'This permanently deletes all progress in this browser. Are you sure?' : 'Erase all progress and start over.'}
        >
          {confirmReset ? (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  resetAll()
                  setConfirmReset(false)
                }}
                className="rounded-xl bg-rose-400/20 px-4 py-2 text-sm font-medium text-rose-400 transition-colors hover:bg-rose-400/30"
              >
                Yes, delete
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-fg-mute transition-colors hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="rounded-xl border border-rose-400/30 px-4 py-2 text-sm text-rose-400 transition-colors hover:bg-rose-400/10"
            >
              Reset
            </button>
          )}
        </Row>
      </section>

      <p className="text-center text-xs text-fg-faint">SpanLab v1.0 · local-first · no accounts, no tracking</p>
    </div>
  )
}
