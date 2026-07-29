import { useCallback, useRef, useState } from 'react'

export interface ChartPoint {
  label: string
  y: number
}

/**
 * Single-series line chart: 2px line, soft area fill, recessive grid, hover
 * crosshair + tooltip, direct end-value label. Identity comes from the card
 * title, so no legend is needed (single series).
 */
export default function LineChart({
  data,
  color,
  height = 180,
  compact = false,
  formatY = (v: number) => String(Math.round(v * 10) / 10),
}: {
  data: ChartPoint[]
  color: string
  height?: number
  compact?: boolean
  formatY?: (v: number) => string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const W = 600
  const H = height
  const padL = compact ? 4 : 40
  const padR = compact ? 4 : 14
  const padT = 12
  const padB = compact ? 4 : 24

  const ys = data.map((d) => d.y)
  const yMin = Math.min(...ys)
  const yMax = Math.max(...ys)
  const spread = yMax - yMin || 1
  const lo = yMin - spread * 0.15
  const hi = yMax + spread * 0.15

  const x = (i: number) =>
    data.length === 1 ? (padL + W - padR) / 2 : padL + (i / (data.length - 1)) * (W - padL - padR)
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB)

  const linePath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(d.y).toFixed(1)}`).join(' ')
  const areaPath = data.length > 1 ? `${linePath} L ${x(data.length - 1).toFixed(1)} ${H - padB} L ${x(0).toFixed(1)} ${H - padB} Z` : ''

  const onMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const rect = svgRef.current?.getBoundingClientRect()
      if (!rect || data.length === 0) return
      const px = ((e.clientX - rect.left) / rect.width) * W
      let best = 0
      let bestDist = Infinity
      for (let i = 0; i < data.length; i++) {
        const d = Math.abs(x(i) - px)
        if (d < bestDist) {
          bestDist = d
          best = i
        }
      }
      setHover(best)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data],
  )

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center text-sm text-fg-faint" style={{ height }}>
        Train to see your trend here
      </div>
    )
  }

  const gid = `grad-${color.replace(/[^a-zA-Z0-9]/g, '')}`
  const gridLines = compact ? [] : [0.25, 0.5, 0.75]

  return (
    <div className="relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full touch-pan-y"
        style={{ height: 'auto' }}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`Trend chart, latest value ${formatY(data[data.length - 1].y)}`}
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridLines.map((g) => {
          const gy = padT + g * (H - padT - padB)
          return <line key={g} x1={padL} x2={W - padR} y1={gy} y2={gy} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        })}

        {!compact && (
          <>
            <text x={padL - 8} y={y(yMax) + 4} textAnchor="end" fontSize="11" fill="rgba(154,163,184,0.7)">
              {formatY(yMax)}
            </text>
            <text x={padL - 8} y={y(yMin) + 4} textAnchor="end" fontSize="11" fill="rgba(154,163,184,0.7)">
              {formatY(yMin)}
            </text>
            <text x={padL} y={H - 6} fontSize="11" fill="rgba(154,163,184,0.7)">
              {data[0].label}
            </text>
            <text x={W - padR} y={H - 6} textAnchor="end" fontSize="11" fill="rgba(154,163,184,0.7)">
              {data[data.length - 1].label}
            </text>
          </>
        )}

        {areaPath && <path d={areaPath} fill={`url(#${gid})`} />}
        <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {/* A lone first data point would otherwise render an invisible path */}
        {data.length === 1 && <circle cx={x(0)} cy={y(data[0].y)} r="4" fill={color} />}

        {/* direct end label */}
        {!compact && (
          <g>
            <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].y)} r="4" fill={color} stroke="#10141f" strokeWidth="2" />
            <text
              x={Math.min(x(data.length - 1) + 8, W - 2)}
              y={y(data[data.length - 1].y) - 8}
              textAnchor="end"
              fontSize="12"
              fontWeight="600"
              fill="#edf0f7"
            >
              {formatY(data[data.length - 1].y)}
            </text>
          </g>
        )}

        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - padB} stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(data[hover].y)} r="4.5" fill={color} stroke="#10141f" strokeWidth="2" />
          </g>
        )}
      </svg>

      {hover !== null && (
        <div
          className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 rounded-lg border border-white/10 bg-ink-800 px-2.5 py-1.5 text-xs shadow-xl"
          style={{ left: `${(x(hover) / W) * 100}%` }}
        >
          <span className="text-fg-mute">{data[hover].label}</span>{' '}
          <span className="font-semibold text-fg">{formatY(data[hover].y)}</span>
        </div>
      )}
    </div>
  )
}
