import { useEffect, useRef, useState } from 'react'

const STEPS = [
  {
    kicker: 'Welcome to SpanLab',
    title: 'Working memory training, rebuilt for ADHD adults',
    body: 'Eight adaptive exercises across verbal, visuospatial and updating domains — the same task paradigms used in the research literature. Sessions are about 15 minutes, and every exercise adjusts to keep you right at your edge.',
  },
  {
    kicker: 'Honest by design',
    title: 'What to actually expect',
    body: "You'll get measurably better at these tasks and closely related memory challenges — that part is well-replicated. Broad claims (higher IQ, cured attention) are not supported by evidence, so we don't make them. Training complements ADHD care; it doesn't replace it.",
  },
  {
    kicker: 'Built for your brain',
    title: 'Forgiving, quiet, flexible',
    body: 'Streaks survive a rest day. Ending a session early still counts. Miss a week and you resume one level down, not at zero. The interface stays out of your way — one task per screen, no clutter, no punishment. Your first sessions calibrate your baseline.',
  },
]

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const s = STEPS[step]
  const last = step === STEPS.length - 1

  // Real-modal behavior: focus moves into the dialog (background is inert
  // via the app shell while onboarding is open)
  useEffect(() => {
    primaryRef.current?.focus()
  }, [step])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={s.kicker}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4 backdrop-blur-md"
    >
      <div key={step} className="panel animate-pop flex w-full max-w-lg flex-col items-center gap-5 p-8 text-center sm:p-10">
        <div className="flex gap-2">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === step ? 'w-8 bg-iris-400' : 'w-3 bg-white/15'}`}
            />
          ))}
        </div>
        <p className="text-xs font-medium tracking-wide text-iris-300 uppercase">{s.kicker}</p>
        <h2 className="font-display text-2xl font-semibold text-fg sm:text-3xl">{s.title}</h2>
        <p className="text-sm leading-relaxed text-fg-mute">{s.body}</p>
        <div className="mt-2 flex items-center gap-4">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="text-sm text-fg-faint transition-colors hover:text-fg-mute">
              Back
            </button>
          )}
          <button
            ref={primaryRef}
            onClick={() => (last ? onDone() : setStep(step + 1))}
            className="rounded-2xl bg-iris-500 px-8 py-3 font-display text-base font-medium text-white transition-all hover:bg-iris-400 active:scale-95"
          >
            {last ? "Let's calibrate" : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
