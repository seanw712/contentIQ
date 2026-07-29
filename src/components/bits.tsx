import type { ReactNode } from 'react'

export function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: ReactNode
  sub?: string
  accent?: boolean
}) {
  return (
    <div className="panel px-5 py-4">
      <p className="text-xs font-medium tracking-wide text-fg-faint uppercase">{label}</p>
      <p className={`mt-1.5 font-display text-3xl font-semibold ${accent ? 'text-gradient' : 'text-fg'}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-fg-mute">{sub}</p>}
    </div>
  )
}

export function ProgressRing({
  value,
  max,
  size = 96,
  label,
}: {
  value: number
  max: number
  size?: number
  label: string
}) {
  const stroke = 8
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const frac = Math.max(0, Math.min(1, max > 0 ? value / max : 0))
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22,1,0.36,1)' }}
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9d8fff" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-semibold text-fg">
          {value}
          <span className="text-fg-faint">/{max}</span>
        </span>
        <span className="text-[10px] text-fg-faint">{label}</span>
      </div>
    </div>
  )
}

export function TrainingCalendar({ days }: { days: { dateISO: string; trained: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {days.map((d) => (
        <div
          key={d.dateISO}
          title={`${d.dateISO}${d.trained ? ' — trained' : ''}`}
          className={`h-4 w-4 rounded-[5px] ${
            d.trained ? 'bg-gradient-to-br from-iris-400 to-sky-400' : 'bg-white/[0.07]'
          }`}
        />
      ))}
    </div>
  )
}

export function DomainChip({ domain, label, color }: { domain: string; label: string; color: string }) {
  return (
    <span
      data-domain={domain}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-fg-mute"
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}
