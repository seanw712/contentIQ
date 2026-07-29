import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { EXERCISE_BY_ID, DOMAIN_LABEL, DOMAIN_COLOR } from '../lib/registry'
import { EXERCISE_COMPONENTS } from '../exercises'
import type { BlockSummary } from '../exercises/engine'
import { resumeLevel } from '../lib/adaptive'
import type { BlockResult, SessionRecord } from '../lib/types'
import { DomainChip } from '../components/bits'

type Phase = 'intro' | 'exercise' | 'interstitial' | 'complete'

export default function Session({ onExit }: { onExit: () => void }) {
  const { data, planSession, recordBlock, completeSession, abandonSession } = useStore()
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>('intro')
  const [lastResult, setLastResult] = useState<BlockResult | null>(null)
  const blockStart = useRef(0)
  const planned = useRef(false)

  useEffect(() => {
    if (planned.current) return
    planned.current = true
    const s = planSession()
    setSessionId(s.id)
    if (s.blocks.length >= s.planned.length) setPhase('complete')
  }, [planSession])

  const session: SessionRecord | undefined = useMemo(
    () => data.sessions.find((s) => s.id === sessionId),
    [data.sessions, sessionId],
  )

  const blockIndex = session?.blocks.length ?? 0
  const exerciseId = session && blockIndex < session.planned.length ? session.planned[blockIndex] : null
  const meta = exerciseId ? EXERCISE_BY_ID[exerciseId] : null
  const startLevel = useMemo(() => {
    if (!meta || !exerciseId) return 0
    const st = data.exercises[exerciseId]
    return resumeLevel(st.level, st.lastPlayedAt, Date.now(), { min: meta.minLevel, max: meta.maxLevel })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId, sessionId, blockIndex])

  const handleFinish = useCallback(
    (summary: BlockSummary) => {
      if (!session || !exerciseId) return
      const result: BlockResult = {
        exerciseId,
        startedAt: blockStart.current,
        durationMs: Date.now() - blockStart.current,
        levelBefore: startLevel,
        levelAfter: summary.levelAfter,
        maxLevel: summary.maxLevel,
        accuracy: summary.accuracy,
        roundsWon: summary.roundsWon,
        roundsTotal: summary.roundsTotal,
      }
      recordBlock(session.id, result)
      setLastResult(result)
      if (blockIndex + 1 >= session.planned.length) {
        completeSession(session.id)
        setPhase('complete')
      } else {
        setPhase('interstitial')
      }
    },
    [session, exerciseId, startLevel, blockIndex, recordBlock, completeSession],
  )

  const endEarly = useCallback(() => {
    if (session) abandonSession(session.id)
    onExit()
  }, [session, abandonSession, onExit])

  if (!session || (!meta && phase !== 'complete')) {
    return phase === 'complete' && session ? <CompleteScreen session={session} onExit={onExit} /> : null
  }

  const Exercise = exerciseId ? EXERCISE_COMPONENTS[exerciseId] : null

  return (
    <div className="animate-fade mx-auto flex w-full max-w-2xl flex-col gap-6">
      {/* Session progress header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {session.planned.map((id, i) => (
            <span
              key={`${id}-${i}`}
              title={EXERCISE_BY_ID[id].name}
              className={`h-2 rounded-full transition-all ${
                i < blockIndex
                  ? 'w-8 bg-gradient-to-r from-iris-400 to-sky-400'
                  : i === blockIndex && phase !== 'complete'
                    ? 'w-8 bg-iris-400/40'
                    : 'w-4 bg-white/10'
              }`}
            />
          ))}
        </div>
        {phase !== 'complete' && (
          <button onClick={endEarly} className="text-sm text-fg-faint transition-colors hover:text-fg-mute">
            End session
          </button>
        )}
      </header>

      {phase === 'intro' && meta && (
        <div className="panel animate-rise flex flex-col items-center gap-5 p-8 text-center">
          <DomainChip domain={meta.domain} label={DOMAIN_LABEL[meta.domain]} color={DOMAIN_COLOR[meta.domain]} />
          <h2 className="font-display text-3xl font-semibold text-fg">{meta.name}</h2>
          <p className="max-w-md text-sm leading-relaxed text-fg-mute">{meta.description}</p>
          <p className="text-sm text-fg-mute">
            Starting at <b className="font-display text-iris-300">{meta.levelLabel}: {startLevel}</b> ·{' '}
            {meta.rounds} rounds
          </p>
          <button
            onClick={() => {
              blockStart.current = Date.now()
              setPhase('exercise')
            }}
            className="rounded-2xl bg-iris-500 px-8 py-3.5 font-display text-lg font-medium text-white transition-all hover:bg-iris-400 active:scale-95"
          >
            Begin
          </button>
          <p className="text-xs text-fg-faint">
            Exercise {blockIndex + 1} of {session.planned.length}
          </p>
        </div>
      )}

      {phase === 'exercise' && meta && Exercise && (
        <div className="panel p-6 sm:p-8">
          <Exercise
            key={`${session.id}-${blockIndex}`}
            meta={meta}
            startLevel={startLevel}
            soundEnabled={data.settings.soundEnabled}
            onFinish={handleFinish}
          />
        </div>
      )}

      {phase === 'interstitial' && lastResult && (
        <Interstitial
          result={lastResult}
          remaining={session.planned.length - blockIndex}
          onContinue={() => setPhase('intro')}
          onEnd={endEarly}
        />
      )}

      {phase === 'complete' && <CompleteScreen session={session} onExit={onExit} />}
    </div>
  )
}

function Interstitial({
  result,
  remaining,
  onContinue,
  onEnd,
}: {
  result: BlockResult
  remaining: number
  onContinue: () => void
  onEnd: () => void
}) {
  const meta = EXERCISE_BY_ID[result.exerciseId]
  const delta = result.levelAfter - result.levelBefore
  return (
    <div className="panel animate-rise flex flex-col items-center gap-5 p-8 text-center">
      <p className="text-xs font-medium tracking-wide text-fg-faint uppercase">{meta.name} complete</p>
      <div className="flex items-center gap-8">
        <div>
          <p className="font-display text-4xl font-semibold text-fg">
            {result.levelAfter}
            {delta !== 0 && (
              <span className={`ml-1.5 text-lg ${delta > 0 ? 'text-mint-400' : 'text-amber-400'}`}>
                {delta > 0 ? `▲${delta}` : `▼${-delta}`}
              </span>
            )}
          </p>
          <p className="text-xs text-fg-mute">{meta.levelLabel}</p>
        </div>
        <div>
          <p className="font-display text-4xl font-semibold text-fg">{Math.round(result.accuracy * 100)}%</p>
          <p className="text-xs text-fg-mute">accuracy</p>
        </div>
        <div>
          <p className="font-display text-4xl font-semibold text-fg">
            {result.roundsWon}
            <span className="text-fg-faint">/{result.roundsTotal}</span>
          </p>
          <p className="text-xs text-fg-mute">rounds won</p>
        </div>
      </div>
      <p className="max-w-sm text-sm leading-relaxed text-fg-mute">
        Take a slow breath before the next one — micro-breaks measurably restore focus.{' '}
        {remaining} exercise{remaining > 1 ? 's' : ''} to go.
      </p>
      <div className="flex items-center gap-4">
        <button
          onClick={onContinue}
          className="rounded-2xl bg-iris-500 px-8 py-3.5 font-display text-lg font-medium text-white transition-all hover:bg-iris-400 active:scale-95"
        >
          Continue
        </button>
        <button onClick={onEnd} className="text-sm text-fg-faint transition-colors hover:text-fg-mute">
          End here — it still counts
        </button>
      </div>
    </div>
  )
}

function CompleteScreen({ session, onExit }: { session: SessionRecord; onExit: () => void }) {
  const ups = session.blocks.filter((b) => b.levelAfter > b.levelBefore).length
  const avgAcc =
    session.blocks.length > 0
      ? Math.round((session.blocks.reduce((s, b) => s + b.accuracy, 0) / session.blocks.length) * 100)
      : 0
  const mins = Math.max(1, Math.round(session.blocks.reduce((s, b) => s + b.durationMs, 0) / 60000))
  return (
    <div className="panel animate-rise flex flex-col items-center gap-6 p-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-iris-400 to-sky-400 shadow-[0_0_50px_rgba(124,108,245,0.5)]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
          <path d="M4 12.5l5 5L20 6.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div>
        <h2 className="font-display text-3xl font-semibold text-fg">Session complete</h2>
        <p className="mt-2 text-sm text-fg-mute">
          The gains consolidate between sessions — especially over sleep.
        </p>
      </div>
      <div className="flex items-center gap-10">
        <div>
          <p className="font-display text-3xl font-semibold text-gradient">{session.blocks.length}</p>
          <p className="text-xs text-fg-mute">exercises</p>
        </div>
        <div>
          <p className="font-display text-3xl font-semibold text-fg">{avgAcc}%</p>
          <p className="text-xs text-fg-mute">avg accuracy</p>
        </div>
        <div>
          <p className="font-display text-3xl font-semibold text-fg">{ups}</p>
          <p className="text-xs text-fg-mute">levels up</p>
        </div>
        <div>
          <p className="font-display text-3xl font-semibold text-fg">{mins}m</p>
          <p className="text-xs text-fg-mute">focused</p>
        </div>
      </div>
      <button
        onClick={onExit}
        className="rounded-2xl bg-iris-500 px-8 py-3.5 font-display text-lg font-medium text-white transition-all hover:bg-iris-400 active:scale-95"
      >
        Back to overview
      </button>
    </div>
  )
}
