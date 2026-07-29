import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { Countdown, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { sample } from '../lib/random'
import { playCorrect, playIncorrect } from '../lib/audio'

type Phase = 'ready' | 'countdown' | 'showing' | 'recall' | 'feedback'

function gridSize(cells: number): number {
  if (cells <= 6) return 4
  if (cells <= 9) return 5
  return 6
}

export default function MatrixSpan({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [selected, setSelected] = useState<Set<number>>(new Set())

  const target = useRef<Set<number>>(new Set())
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

  const cells = engine.level
  const size = gridSize(cells)

  const startRound = useCallback(() => {
    const all = Array.from({ length: size * size }, (_, i) => i)
    target.current = new Set(sample(all, cells))
    setSelected(new Set())
    setPhase('showing')
    // Exposure scales with load: ~1s base + 150ms per cell
    later(() => setPhase('recall'), 900 + 150 * cells)
  }, [cells, size, later])

  const toggle = useCallback(
    (i: number) => {
      if (phase !== 'recall') return
      setSelected((prev) => {
        const next = new Set(prev)
        if (next.has(i)) next.delete(i)
        else if (next.size < cells) next.add(i)
        return next
      })
    },
    [phase, cells],
  )

  const submit = useCallback(() => {
    let hit = 0
    for (const i of selected) if (target.current.has(i)) hit++
    const acc = hit / target.current.size
    const exact = acc === 1 && selected.size === target.current.size
    if (exact) playCorrect(soundEnabled)
    else playIncorrect(soundEnabled)
    engine.completeRound(exact ? 'up' : 'down', acc)
    setPhase('feedback')
  }, [selected, soundEnabled, engine])

  useEffect(() => {
    if (phase !== 'feedback' || engine.finished) return
    const t = setTimeout(() => setPhase('countdown'), 1700)
    return () => clearTimeout(t)
  }, [phase, engine.finished])

  const cellPx = size === 4 ? 'h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]' : size === 5 ? 'h-[3.2rem] w-[3.2rem] sm:h-14 sm:w-14' : 'h-11 w-11 sm:h-12 sm:w-12'

  return (
    <div className="flex flex-col gap-6">
      <RoundBar round={engine.round} roundsTotal={engine.roundsTotal} level={cells} levelLabel={meta.levelLabel} />

      {phase === 'ready' && (
        <Stage>
          <Prompt>
            A pattern of <b className="text-fg">{cells} squares</b> flashes briefly. Reproduce it from memory —
            position matters, order doesn't.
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
          {phase === 'recall' && (
            <Prompt>
              Tap the squares that were lit — {selected.size}/{cells} placed.
            </Prompt>
          )}
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
            {Array.from({ length: size * size }, (_, i) => {
              const lit = phase === 'showing' && target.current.has(i)
              const isSel = phase === 'recall' && selected.has(i)
              return (
                <button
                  key={i}
                  onClick={() => toggle(i)}
                  disabled={phase !== 'recall'}
                  className={`${cellPx} rounded-xl border transition-all ${
                    lit
                      ? 'border-iris-300 bg-gradient-to-br from-iris-400 to-sky-400 shadow-[0_0_24px_rgba(124,108,245,0.45)]'
                      : isSel
                        ? 'border-iris-400/70 bg-iris-500/30'
                        : 'border-white/10 bg-white/[0.04]'
                  } ${phase === 'recall' ? 'hover:border-iris-400/40 active:scale-90' : ''}`}
                />
              )
            })}
          </div>
          {phase === 'recall' && (
            <button
              onClick={submit}
              disabled={selected.size !== cells}
              className="rounded-xl bg-iris-500 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-iris-400 active:scale-95 disabled:opacity-30"
            >
              Check
            </button>
          )}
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
