import { useMemo } from 'react'
import { useStore } from '../state/store'
import { EXERCISES, DOMAIN_LABEL, DOMAIN_COLOR, estimateSessionMinutes } from '../lib/registry'
import { currentStreak, sessionsThisWeek, totalTrainingMinutes, wmIndex } from '../lib/stats'
import { localDateISO } from '../lib/storage'
import { ProgressRing, StatTile, DomainChip } from '../components/bits'

export default function Dashboard({ onStartSession }: { onStartSession: () => void }) {
  const { data } = useStore()
  const today = localDateISO()

  const { doneToday, openToday, weekCount, streak, index, minutes, completedSessions } = useMemo(() => {
    const todaySessions = data.sessions.filter((s) => s.dateISO === today)
    return {
      doneToday: todaySessions.some((s) => s.completedAt !== null && s.blocks.length > 0),
      openToday: todaySessions.find((s) => s.completedAt === null && s.blocks.length > 0),
      weekCount: sessionsThisWeek(data.sessions),
      streak: currentStreak(data.sessions),
      index: wmIndex(data),
      minutes: totalTrainingMinutes(data.sessions),
      completedSessions: data.sessions.filter((s) => s.completedAt !== null && s.blocks.length > 0).length,
    }
  }, [data, today])

  const totalTarget = data.settings.weeklyGoal * data.settings.programWeeks
  const estMinutes = estimateSessionMinutes(data.settings.blocksPerSession)
  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="animate-rise flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-fg-mute">{dateLabel}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-fg">
            {doneToday ? 'Done for today.' : openToday ? 'Welcome back.' : 'Ready to train?'}
          </h1>
        </div>
        {streak > 0 && (
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-1.5 text-sm font-medium text-amber-400">
            ◆ {streak}-day streak
          </span>
        )}
      </header>

      {/* Today's session */}
      <section className="panel flex flex-wrap items-center justify-between gap-6 p-6 sm:p-8">
        <div className="max-w-md">
          <p className="text-xs font-medium tracking-wide text-iris-300 uppercase">Today's session</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-fg">
            {doneToday
              ? 'Session complete — rest is part of training'
              : openToday
                ? `Resume — ${openToday.blocks.length} of ${openToday.planned.length} exercises done`
                : `${data.settings.blocksPerSession} exercises · about ${estMinutes} minutes`}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-mute">
            {doneToday
              ? 'Consolidation happens between sessions. Come back tomorrow — or add an extra session if you genuinely want one.'
              : 'A rotating mix across verbal, visuospatial and updating tasks, each adapting to your edge. Stop at any point — completed exercises always count.'}
          </p>
          <button
            onClick={onStartSession}
            className="mt-5 rounded-2xl bg-iris-500 px-7 py-3.5 font-display text-lg font-medium text-white shadow-[0_8px_30px_-8px_rgba(124,108,245,0.7)] transition-all hover:bg-iris-400 active:scale-95"
          >
            {doneToday ? 'Extra session' : openToday ? 'Resume session' : 'Start session'}
          </button>
        </div>
        <div className="flex items-center gap-6">
          <ProgressRing value={weekCount} max={data.settings.weeklyGoal} label="this week" />
          <div className="text-sm text-fg-mute">
            <p className="font-display text-2xl font-semibold text-fg">
              {completedSessions}
              <span className="text-fg-faint"> / {totalTarget}</span>
            </p>
            <p>sessions in your</p>
            <p>{data.settings.programWeeks}-week program</p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Training index"
          value={index === null ? '—' : `${index > 0 ? '+' : ''}${index}%`}
          sub={index === null ? 'appears after a few sessions' : 'level growth on trained tasks'}
          accent={index !== null && index > 0}
        />
        <StatTile label="Streak" value={streak} sub="survives one rest day" />
        <StatTile label="This week" value={`${weekCount}/${data.settings.weeklyGoal}`} sub="sessions toward goal" />
        <StatTile label="Total time" value={`${minutes}m`} sub="focused training" />
      </section>

      {/* Exercise pool */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="font-display text-lg font-semibold text-fg">Your exercise pool</h3>
          <p className="text-xs text-fg-faint">sessions rotate through these — no two days alike</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EXERCISES.map((m) => {
            const st = data.exercises[m.id]
            return (
              <div key={m.id} className="panel panel-hover flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-display text-base font-semibold text-fg">{m.name}</h4>
                  <DomainChip domain={m.domain} label={DOMAIN_LABEL[m.domain]} color={DOMAIN_COLOR[m.domain]} />
                </div>
                <p className="text-xs leading-relaxed text-fg-mute">{m.tagline}</p>
                <div className="mt-auto flex items-center gap-4 text-sm">
                  <span className="text-fg-mute">
                    {m.levelLabel} <b className="font-display text-fg">{st.level}</b>
                  </span>
                  <span className="text-fg-faint">
                    best <b className="font-display text-fg-mute">{st.best}</b>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
