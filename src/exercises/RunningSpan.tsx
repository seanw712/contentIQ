import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { Countdown, LetterPad, positionAccuracy, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { randInt, sample } from '../lib/random'
import { SPAN_LETTERS } from '../lib/words'
import { playCorrect, playIncorrect, speak, speechAvailable } from '../lib/audio'

const LETTER_MS = 800
const GAP_MS = 200

type Phase = 'ready' | 'countdown' | 'showing' | 'recall' | 'feedback'

export default function RunningSpan({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [shown, setShown] = useState<string | null>(null)
  const [picked, setPicked] = useState<string[]>([])

  const stream = useRef<string[]>([])
  /** Answer window captured at scoring time — engine.level moves before feedback renders */
  const answerKey = useRef<string[]>([])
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

  const k = engine.level

  const startRound = useCallback(() => {
    // Unknown stream length forces continuous updating; distinct letters keep
    // recall unambiguous.
    const len = Math.min(k + randInt(2, 6), SPAN_LETTERS.length)
    stream.current = sample(SPAN_LETTERS, len)
    setPicked([])
    setPhase('showing')
    playItem(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k])

  const playItem = useCallback(
    (i: number) => {
      if (i >= stream.current.length) {
        setShown(null)
        later(() => setPhase('recall'), 300)
        return
      }
      const l = stream.current[i]
      setShown(l)
      if (useAudio) speak(l, true)
      later(() => {
        setShown(null)
        later(() => playItem(i + 1), GAP_MS)
      }, LETTER_MS)
    },
    [later, useAudio],
  )

  const submitRecall = useCallback(() => {
    const lastK = stream.current.slice(-k)
    answerKey.current = lastK
    const acc = positionAccuracy(lastK, picked)
    const exact = acc === 1
    if (exact) playCorrect(soundEnabled)
    else playIncorrect(soundEnabled)
    engine.completeRound(exact ? 'up' : 'down', acc)
    setPhase('feedback')
  }, [k, picked, soundEnabled, engine])

  useEffect(() => {
    if (phase !== 'feedback' || engine.finished) return
    const t = setTimeout(() => setPhase('countdown'), 1700)
    return () => clearTimeout(t)
  }, [phase, engine.finished])

  return (
    <div className="flex flex-col gap-6">
      <RoundBar round={engine.round} roundsTotal={engine.roundsTotal} level={k} levelLabel={meta.levelLabel} />

      {phase === 'ready' && (
        <Stage>
          <Prompt>
            Letters stream past and stop <b className="text-fg">without warning</b>. When they stop, recall the{' '}
            <b className="text-fg">last {k}</b> letters in order. You never know how long the stream is — keep
            updating.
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
          <Prompt>
            The stream stopped — recall the last <b className="text-fg">{k}</b> letters, oldest first.
          </Prompt>
          <LetterPad
            letters={SPAN_LETTERS}
            picked={picked}
            target={k}
            onPick={(l) => setPicked((p) => [...p, l])}
            onUndo={() => setPicked((p) => p.slice(0, -1))}
            onSubmit={submitRecall}
          />
        </Stage>
      )}

      {phase === 'feedback' && engine.lastOutcome && (
        <Stage>
          <RoundFeedback outcome={engine.lastOutcome} level={engine.level} />
          <p className="text-sm text-fg-faint">
            Last letters were{' '}
            <span className="font-display tracking-[0.25em] text-fg-mute">{answerKey.current.join(' ')}</span>
          </p>
        </Stage>
      )}
    </div>
  )
}
