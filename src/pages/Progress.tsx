import { useMemo } from 'react'
import { useStore } from '../state/store'
import { EXERCISES, DOMAIN_CHART_COLOR, DOMAIN_LABEL, DOMAIN_COLOR } from '../lib/registry'
import { currentStreak, dailyPoints, ema, sessionsThisWeek, totalTrainingMinutes, trainingCalendar, wmIndex } from '../lib/stats'
import LineChart from '../components/LineChart'
import type { ChartPoint } from '../components/LineChart'
import { StatTile, TrainingCalendar, DomainChip } from '../components/bits'

function shortDate(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${Number(d)}/${Number(m)}`
}

export default function Progress() {
  const { data } = useStore()

  const points = useMemo(() => dailyPoints(data.sessions), [data.sessions])
  const index = wmIndex(data)
  const streak = currentStreak(data.sessions)
  const minutes = totalTrainingMinutes(data.sessions)
  const week = sessionsThisWeek(data.sessions)
  const calendar = useMemo(() => trainingCalendar(data.sessions, 28), [data.sessions])

  /** Composite index per day: mean level vs baseline across exercises trained that day */
  const indexSeries: ChartPoint[] = useMemo(() => {
    return points
      .map((p) => {
        const ratios: number[] = []
        for (const [id, lvl] of Object.entries(p.byExercise)) {
          const base = data.exercises[id as keyof typeof data.exercises]?.baseline
          if (base && base > 0 && lvl !== undefined) ratios.push(lvl / base)
        }
        if (ratios.length === 0) return null
        const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length
        return { label: shortDate(p.dateISO), y: Math.round((mean - 1) * 100) }
      })
      .filter((x): x is ChartPoint => x !== null)
  }, [points, data.exercises])

  const accuracySeries: ChartPoint[] = useMemo(() => {
    const smoothed = ema(points.map((p) => p.accuracy * 100))
    return points.map((p, i) => ({ label: shortDate(p.dateISO), y: Math.round(smoothed[i]) }))
  }, [points])

  const recentSessions = useMemo(
    () =>
      [...data.sessions]
        .filter((s) => s.blocks.length > 0)
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, 8),
    [data.sessions],
  )

  const hasData = points.length > 0

  return (
    <div className="animate-rise flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-fg">Progress</h1>
        <p className="mt-1 text-sm text-fg-mute">
          These curves track your <b className="text-fg">training levels</b> — real gains on the trained tasks.
          They aren't a claim about IQ or symptoms; see the Science page for what transfers.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Training index"
          value={index === null ? '—' : `${index > 0 ? '+' : ''}${index}%`}
          sub="mean level growth vs baseline"
          accent={index !== null && index > 0}
        />
        <StatTile label="Streak" value={streak} sub="training days" />
        <StatTile label="This week" value={`${week}/${data.settings.weeklyGoal}`} sub="sessions" />
        <StatTile label="Total time" value={`${minutes}m`} sub="all sessions" />
      </section>

      {!hasData ? (
        <section className="panel flex flex-col items-center gap-3 p-12 text-center">
          <p className="font-display text-xl font-semibold text-fg">No data yet</p>
          <p className="max-w-sm text-sm text-fg-mute">
            Complete your first session and your trajectories will start here. The first few sessions calibrate
            your baseline levels.
          </p>
        </section>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="panel p-5">
              <h3 className="mb-1 font-display text-base font-semibold text-fg">Training index over time</h3>
              <p className="mb-4 text-xs text-fg-faint">composite level growth across exercises, % vs baseline</p>
              <LineChart data={indexSeries} color="#7c6cf5" formatY={(v) => `${v > 0 ? '+' : ''}${Math.round(v)}%`} />
            </div>
            <div className="panel p-5">
              <h3 className="mb-1 font-display text-base font-semibold text-fg">Accuracy trend</h3>
              <p className="mb-4 text-xs text-fg-faint">
                smoothed daily accuracy — high but not perfect means difficulty is calibrated right
              </p>
              <LineChart data={accuracySeries} color="#0284c7" formatY={(v) => `${Math.round(v)}%`} />
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="font-display text-lg font-semibold text-fg">Per-exercise levels</h3>
              <p className="text-xs text-fg-faint">level after each training day</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {EXERCISES.map((m) => {
                const series: ChartPoint[] = points
                  .filter((p) => p.byExercise[m.id] !== undefined)
                  .map((p) => ({ label: shortDate(p.dateISO), y: p.byExercise[m.id]! }))
                const st = data.exercises[m.id]
                return (
                  <div key={m.id} className="panel p-4">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <h4 className="truncate font-display text-sm font-semibold text-fg">{m.shortName}</h4>
                      <DomainChip domain={m.domain} label={DOMAIN_LABEL[m.domain]} color={DOMAIN_COLOR[m.domain]} />
                    </div>
                    <p className="mb-2 text-[11px] text-fg-faint">
                      {m.levelLabel} {st.level} · best {st.best}
                    </p>
                    {series.length > 0 ? (
                      <LineChart data={series} color={DOMAIN_CHART_COLOR[m.domain]} height={64} compact />
                    ) : (
                      <p className="flex h-16 items-center text-xs text-fg-faint">not trained yet</p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2 lg:items-start">
            <div className="panel p-5">
              <h3 className="mb-4 font-display text-base font-semibold text-fg">Last 4 weeks</h3>
              <TrainingCalendar days={calendar} />
              <p className="mt-3 text-xs text-fg-faint">
                consistency beats intensity — spaced sessions consolidate better than cramming
              </p>
            </div>
            <div className="panel p-5">
              <h3 className="mb-3 font-display text-base font-semibold text-fg">Recent sessions</h3>
              <div className="flex flex-col divide-y divide-white/5">
                {recentSessions.map((s) => {
                  const acc = Math.round((s.blocks.reduce((x, b) => x + b.accuracy, 0) / s.blocks.length) * 100)
                  const mins = Math.max(1, Math.round(s.blocks.reduce((x, b) => x + b.durationMs, 0) / 60000))
                  return (
                    <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-fg">{s.dateISO}</span>
                      <span className="text-fg-mute">{s.blocks.length} exercises</span>
                      <span className="text-fg-mute">{acc}% acc</span>
                      <span className="text-fg-faint">{mins}m</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
