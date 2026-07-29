import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { Countdown, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { DIGITS } from '../lib/words'
import { pickOther } from '../lib/random'
import { playCorrect, playIncorrect, speak, speechAvailable } from '../lib/audio'

const DIGIT_MS = 900
const GAP_MS = 150

type Phase = 'ready' | 'countdown' | 'showing' | 'recall' | 'feedback'

export default function DigitSpanBackward({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [shown, setShown] = useState<string | null>(null)
  const [entered, setEntered] = useState<string[]>([])

  const target = useRef<string[]>([])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const alive = useRef(true)
  const [useAudio] = useState(() => soundEnabled && speechAvailable())

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      timers.current.forEach(clearTimeout)
      try {
        window.speechSynthesis?.cancel()
      } catch {
        /* noop */
      }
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
    // No immediate repeats — "3 3" is genuinely ambiguous when spoken
    const seq: string[] = []
    for (let i = 0; i < len; i++) seq.push(i === 0 ? DIGITS[Math.floor(Math.random() * 9)] : pickOther(DIGITS, seq[i - 1]))
    target.current = seq
    setEntered([])
    setPhase('showing')
    playDigit(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [len])

  const playDigit = useCallback(
    (i: number) => {
      if (i >= target.current.length) {
        setShown(null)
        later(() => setPhase('recall'), 300)
        return
      }
      const d = target.current[i]
      setShown(d)
      if (useAudio) speak(d, true)
      later(() => {
        setShown(null)
        later(() => playDigit(i + 1), GAP_MS)
      }, DIGIT_MS)
    },
    [later, useAudio],
  )

  const submit = useCallback(
    (final: string[]) => {
      const reversed = [...target.current].reverse()
      let correct = 0
      for (let i = 0; i < reversed.length; i++) if (final[i] === reversed[i]) correct++
      const acc = correct / reversed.length
      const exact = acc === 1
      if (exact) playCorrect(soundEnabled)
      else playIncorrect(soundEnabled)
      engine.completeRound(exact ? 'up' : 'down', acc)
      setPhase('feedback')
    },
    [soundEnabled, engine],
  )

  const enterDigit = useCallback(
    (d: string) => {
      if (phase !== 'recall' || entered.length >= target.current.length) return
      const next = [...entered, d]
      setEntered(next)
      if (next.length === target.current.length) submit(next)
    },
    [phase, entered, submit],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'recall') return
      if (/^[1-9]$/.test(e.key)) enterDigit(e.key)
      if (e.key === 'Backspace') setEntered((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, enterDigit])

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
            {useAudio ? 'Listen to' : 'Watch'} {len} digits, then enter them in{' '}
            <b className="text-fg">reverse order</b> — last digit first.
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

      {phase === 'showing' && (
        <Stage>
          <div className="flex h-40 w-40 items-center justify-center rounded-3xl border border-iris-400/30 bg-white/[0.03]">
            {shown && <span className="animate-pop font-display text-8xl font-bold text-fg">{shown}</span>}
          </div>
        </Stage>
      )}

      {phase === 'recall' && (
        <Stage>
          <Prompt>Enter the digits in reverse order.</Prompt>
          <div className="flex min-h-12 items-center gap-2">
            {Array.from({ length: target.current.length }, (_, i) => (
              <span
                key={i}
                className={`flex h-12 w-10 items-center justify-center rounded-xl border font-display text-xl font-semibold ${
                  entered[i] ? 'border-iris-400/50 bg-iris-500/20 text-fg' : 'border-white/10 bg-white/5 text-fg-faint'
                }`}
              >
                {entered[i] ?? ''}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {DIGITS.map((d) => (
              <button
                key={d}
                onClick={() => enterDigit(d)}
                className="h-14 w-14 rounded-xl border border-white/10 bg-white/5 font-display text-xl font-medium text-fg transition-all hover:border-iris-400/40 hover:bg-white/10 active:scale-90"
              >
                {d}
              </button>
            ))}
          </div>
          <button
            onClick={() => setEntered((p) => p.slice(0, -1))}
            disabled={entered.length === 0}
            className="rounded-xl border border-white/10 px-5 py-2.5 text-sm text-fg-mute transition-colors hover:bg-white/5 disabled:opacity-30"
          >
            Undo
          </button>
        </Stage>
      )}

      {phase === 'feedback' && engine.lastOutcome && (
        <Stage>
          <RoundFeedback outcome={engine.lastOutcome} level={engine.level} />
          <p className="text-sm text-fg-faint">
            Sequence was{' '}
            <span className="font-display tracking-[0.25em] text-fg-mute">{target.current.join(' ')}</span>
          </p>
        </Stage>
      )}
    </div>
  )
}
