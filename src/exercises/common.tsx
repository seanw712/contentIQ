import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { RoundOutcome } from './engine'

/** 3-2-1 countdown, then fires onDone */
export function Countdown({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(3)
  useEffect(() => {
    if (n === 0) {
      onDone()
      return
    }
    const t = setTimeout(() => setN((x) => x - 1), 750)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])
  return (
    <div key={n} className="animate-pop font-display text-7xl font-bold text-iris-300">
      {n > 0 ? n : ''}
    </div>
  )
}

export function RoundBar({
  round,
  roundsTotal,
  level,
  levelLabel,
}: {
  round: number
  roundsTotal: number
  level: number
  levelLabel: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <div className="flex items-center gap-2">
        {Array.from({ length: roundsTotal }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 w-6 rounded-full transition-colors ${
              i < round ? 'bg-iris-400' : i === round ? 'bg-iris-400/50' : 'bg-white/10'
            }`}
          />
        ))}
        <span className="ml-1 text-fg-faint">
          Round {Math.min(round + 1, roundsTotal)}/{roundsTotal}
        </span>
      </div>
      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-display font-medium text-fg">
        {levelLabel}: <span className="text-iris-300">{level}</span>
      </span>
    </div>
  )
}

export function RoundFeedback({ outcome, level }: { outcome: RoundOutcome; level: number }) {
  const msg =
    outcome === 'up'
      ? { text: `Level up — now ${level}`, cls: 'text-mint-400' }
      : outcome === 'down'
        ? { text: `Easing back to ${level}`, cls: 'text-amber-400' }
        : { text: `Holding at ${level}`, cls: 'text-fg-mute' }
  return (
    <div className={`animate-pop text-center font-display text-2xl font-semibold ${msg.cls}`}>{msg.text}</div>
  )
}

export function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[380px] flex-col items-center justify-center gap-8 py-6">{children}</div>
  )
}

export function Prompt({ children }: { children: ReactNode }) {
  return <p className="text-center text-base text-fg-mute">{children}</p>
}

export function BigButton({
  onClick,
  children,
  active,
  disabled,
  tone = 'default',
}: {
  onClick: () => void
  children: ReactNode
  active?: boolean
  disabled?: boolean
  tone?: 'default' | 'good' | 'bad'
}) {
  const toneCls =
    tone === 'good'
      ? 'border-mint-400/60 bg-mint-400/15 text-mint-400'
      : tone === 'bad'
        ? 'border-rose-400/60 bg-rose-400/15 text-rose-400'
        : active
          ? 'border-iris-400/70 bg-iris-500/25 text-fg'
          : 'border-white/10 bg-white/5 text-fg hover:border-iris-400/40 hover:bg-white/10'
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`min-w-32 rounded-2xl border px-6 py-4 font-display text-lg font-medium transition-all active:scale-95 disabled:opacity-40 ${toneCls}`}
    >
      {children}
    </button>
  )
}

/** Letter pad for serial recall */
export function LetterPad({
  letters,
  picked,
  onPick,
  onUndo,
  onSubmit,
  target,
}: {
  letters: readonly string[]
  picked: string[]
  onPick: (l: string) => void
  onUndo: () => void
  onSubmit: () => void
  target: number
}) {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex min-h-12 items-center gap-2">
        {Array.from({ length: target }, (_, i) => (
          <span
            key={i}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border font-display text-lg font-semibold ${
              picked[i] ? 'border-iris-400/50 bg-iris-500/20 text-fg' : 'border-white/10 bg-white/5 text-fg-faint'
            }`}
          >
            {picked[i] ?? ''}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {letters.map((l) => (
          <button
            key={l}
            onClick={() => onPick(l)}
            disabled={picked.length >= target || picked.includes(l)}
            className="h-12 w-12 rounded-xl border border-white/10 bg-white/5 font-display text-lg font-medium text-fg transition-all hover:border-iris-400/40 hover:bg-white/10 active:scale-90 disabled:opacity-30"
          >
            {l}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <button
          onClick={onUndo}
          disabled={picked.length === 0}
          className="rounded-xl border border-white/10 px-5 py-2.5 text-sm text-fg-mute transition-colors hover:bg-white/5 disabled:opacity-30"
        >
          Undo
        </button>
        <button
          onClick={onSubmit}
          disabled={picked.length !== target}
          className="rounded-xl bg-iris-500 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-iris-400 active:scale-95 disabled:opacity-30"
        >
          Submit
        </button>
      </div>
    </div>
  )
}

/** Compare recall to target; returns proportion of positions correct */
export function positionAccuracy(target: readonly string[], response: readonly string[]): number {
  if (target.length === 0) return 0
  let correct = 0
  for (let i = 0; i < target.length; i++) if (response[i] === target[i]) correct++
  return correct / target.length
}
