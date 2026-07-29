import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { Countdown, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { sample } from '../lib/random'
import { playCorrect, playIncorrect, playTick } from '../lib/audio'

const LIGHT_MS = 650
const GAP_MS = 300

/** Scattered block layout (percent coordinates), after the classic Corsi board */
const BLOCKS: { x: number; y: number }[] = [
  { x: 12, y: 16 },
  { x: 46, y: 6 },
  { x: 78, y: 14 },
  { x: 8, y: 48 },
  { x: 38, y: 38 },
  { x: 66, y: 44 },
  { x: 88, y: 52 },
  { x: 24, y: 74 },
  { x: 58, y: 78 },
]

type Phase = 'ready' | 'countdown' | 'showing' | 'recall' | 'feedback'

export default function CorsiBlocks({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [lit, setLit] = useState<number | null>(null)
  const [picked, setPicked] = useState<number[]>([])

  const target = useRef<number[]>([])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      timers.current.forEach(clearTimeout)
    }
  }, [])

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      if (alive.current) fn()
    }, ms)
    timers.current.push(t)
  }, [])

  const len = engine.level

  const startRound = useCallback(() => {
    target.current = sample(
      Array.from({ length: BLOCKS.length }, (_, i) => i),
      Math.min(len, BLOCKS.length),
    )
    setPicked([])
    setPhase('showing')
    playSequence(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [len])

  const playSequence = useCallback(
    (i: number) => {
      if (i >= target.current.length) {
        setLit(null)
        later(() => setPhase('recall'), 350)
        return
      }
      setLit(target.current[i])
      playTick(soundEnabled)
      later(() => {
        setLit(null)
        later(() => playSequence(i + 1), GAP_MS)
      }, LIGHT_MS)
    },
    [later, soundEnabled],
  )

  const tap = useCallback(
    (i: number) => {
      if (phase !== 'recall') return
      if (picked.length >= target.current.length) return
      const next = [...picked, i]
      setPicked(next)
      if (next.length === target.current.length) {
        const reversed = [...target.current].reverse()
        let prefix = 0
        for (let k = 0; k < reversed.length; k++) {
          if (next[k] === reversed[k]) prefix++
          else break
        }
        const exact = prefix === reversed.length
        const acc = prefix / reversed.length
        if (exact) playCorrect(soundEnabled)
        else playIncorrect(soundEnabled)
        engine.completeRound(exact ? 'up' : 'down', acc)
        setPhase('feedback')
      }
    },
    [phase, picked, soundEnabled, engine],
  )

  useEffect(() => {
    if (phase !== 'feedback' || engine.finished) return
    const t = setTimeout(() => setPhase('countdown'), 1700)
    return () => clearTimeout(t)
  }, [phase, engine.finished])

  return (
    <div className="flex flex-col gap-6">
      <RoundBar round={engine.round} roundsTotal={engine.roundsTotal} level={len} levelLabel={meta.levelLabel} />

      {phase === 'ready' && (
        <Stage>
          <Prompt>
            Watch {len} blocks light up in sequence, then tap them in{' '}
            <b className="text-fg">reverse order</b> — last one first.
          </Prompt>
          <button
            onClick={() => setPhase('countdown')}
            className="rounded-2xl bg-iris-500 px-8 py-3.5 font-display text-lg font-medium text-white transition-all hover:bg-iris-400 active:scale-95"
          >
            Start round
          </button>
        </Stage>
      )}

      {phase === 'countdown' && (
        <Stage>
          <Countdown onDone={startRound} />
        </Stage>
      )}

      {(phase === 'showing' || phase === 'recall') && (
        <Stage>
          {phase === 'recall' && <Prompt>Tap in reverse order — most recent first.</Prompt>}
          <div className="relative h-80 w-full max-w-md">
            {BLOCKS.map((b, i) => {
              const order = picked.indexOf(i)
              return (
                <button
                  key={i}
                  onClick={() => tap(i)}
                  disabled={phase !== 'recall' || order >= 0}
                  style={{ left: `${b.x}%`, top: `${b.y}%` }}
                  className={`absolute flex h-14 w-14 items-center justify-center rounded-xl border font-display text-base font-semibold transition-all sm:h-16 sm:w-16 ${
                    lit === i
                      ? 'scale-110 border-iris-300 bg-gradient-to-br from-iris-400 to-sky-400 shadow-[0_0_30px_rgba(124,108,245,0.6)]'
                      : order >= 0
                        ? 'border-iris-400/60 bg-iris-500/25 text-fg'
                        : 'border-white/12 bg-white/[0.06] text-transparent'
                  } ${phase === 'recall' && order < 0 ? 'hover:border-iris-400/50 active:scale-90' : ''}`}
                >
                  {order >= 0 ? order + 1 : ''}
                </button>
              )
            })}
          </div>
        </Stage>
      )}

      {phase === 'feedback' && engine.lastOutcome && (
        <Stage>
          <RoundFeedback outcome={engine.lastOutcome} level={engine.level} />
        </Stage>
      )}
    </div>
  )
}
