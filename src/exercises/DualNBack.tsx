import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlockEngine } from './engine'
import type { ExerciseProps } from './engine'
import { Countdown, Prompt, RoundBar, RoundFeedback, Stage } from './common'
import { nBackSequence } from '../lib/random'
import { NBACK_LETTERS } from '../lib/words'
import { speak, speechAvailable } from '../lib/audio'

/** Jaeggi-protocol timing: 500 ms stimulus + 2500 ms interstimulus interval = 3 s per trial */
const STIM_MS = 500
const TRIAL_MS = 3000
const TARGETS_PER_STREAM = 6

/** 8 outer cells of a 3×3 grid (center excluded, standard layout) */
const CELLS = [0, 1, 2, 3, 5, 6, 7, 8]

type Phase = 'ready' | 'countdown' | 'playing' | 'feedback'

/**
 * Brain Workshop-style scoring: only target-relevant events count.
 * accuracy = hits / (hits + misses + false alarms); correct rejections are
 * excluded, otherwise passive non-play would floor at ~70% and the
 * level-down path would be unreachable.
 */
interface Judged {
  hits: number
  misses: number
  falseAlarms: number
}

export default function DualNBack({ meta, startLevel, soundEnabled, onFinish }: ExerciseProps) {
  const engine = useBlockEngine(meta, startLevel, onFinish)
  const [phase, setPhase] = useState<Phase>('ready')
  const [activeCell, setActiveCell] = useState<number | null>(null)
  const [shownLetter, setShownLetter] = useState<string | null>(null)
  const [trial, setTrial] = useState(0)
  const [trials, setTrials] = useState(0)
  const [posPressed, setPosPressed] = useState(false)
  const [letPressed, setLetPressed] = useState(false)
  const [posTint, setPosTint] = useState<'good' | 'bad' | null>(null)
  const [letTint, setLetTint] = useState<'good' | 'bad' | null>(null)

  // Captured once per block so a mid-trial voices-loaded event can't flip
  // the stimulus channel under the user
  const [useAudio] = useState(() => soundEnabled && speechAvailable())
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const seq = useRef<{ pos: number[]; let: string[] }>({ pos: [], let: [] })
  const pressed = useRef({ pos: false, let: false })
  const judged = useRef<Judged>({ hits: 0, misses: 0, falseAlarms: 0 })
  const alive = useRef(true)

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

  const n = engine.level

  const startRound = useCallback(() => {
    const total = 20 + n
    seq.current = {
      pos: nBackSequence(CELLS, total, n, TARGETS_PER_STREAM),
      let: nBackSequence([...NBACK_LETTERS], total, n, TARGETS_PER_STREAM),
    }
    judged.current = { hits: 0, misses: 0, falseAlarms: 0 }
    setTrials(total)
    setTrial(0)
    setPhase('playing')
    runTrial(0, total)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])

  const runTrial = useCallback(
    (i: number, total: number) => {
      pressed.current = { pos: false, let: false }
      setPosPressed(false)
      setLetPressed(false)
      setPosTint(null)
      setLetTint(null)
      setTrial(i)
      setActiveCell(seq.current.pos[i])
      const letter = seq.current.let[i]
      if (useAudio) speak(letter, true)
      setShownLetter(letter)

      later(() => {
        setActiveCell(null)
        if (useAudio) setShownLetter(null)
      }, STIM_MS)

      later(() => {
        if (!useAudio) setShownLetter(null)
        // Judge this trial (only trials with an n-back history are scorable)
        if (i >= n) {
          const posMatch = seq.current.pos[i] === seq.current.pos[i - n]
          const letMatch = seq.current.let[i] === seq.current.let[i - n]
          for (const [match, wasPressed] of [
            [posMatch, pressed.current.pos],
            [letMatch, pressed.current.let],
          ] as const) {
            if (match && wasPressed) judged.current.hits += 1
            else if (match && !wasPressed) judged.current.misses += 1
            else if (!match && wasPressed) judged.current.falseAlarms += 1
            // correct rejections intentionally uncounted
          }
          const posOK = pressed.current.pos === posMatch
          const letOK = pressed.current.let === letMatch
          // Brief truth tint so learning signal is immediate but quiet
          if (pressed.current.pos || posMatch) setPosTint(posOK ? 'good' : 'bad')
          if (pressed.current.let || letMatch) setLetTint(letOK ? 'good' : 'bad')
        }
        if (i + 1 < total) {
          later(() => runTrial(i + 1, total), 0)
        } else {
          later(() => endRound(), 400)
        }
      }, TRIAL_MS)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [n, useAudio, later],
  )

  const endRound = useCallback(() => {
    const { hits, misses, falseAlarms } = judged.current
    const denom = hits + misses + falseAlarms
    const acc = denom > 0 ? hits / denom : 0
    // Jaeggi / Brain Workshop convention: raise n at >=80%, drop below 50%
    const outcome = acc >= 0.8 ? 'up' : acc < 0.5 ? 'down' : 'hold'
    engine.completeRound(outcome, acc)
    setPhase('feedback')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine.completeRound])

  // Advance from feedback to the next round (or stop when the block is done)
  useEffect(() => {
    if (phase !== 'feedback') return
    if (engine.finished) return
    const t = setTimeout(() => setPhase('countdown'), 1700)
    return () => clearTimeout(t)
  }, [phase, engine.finished])

  const press = useCallback(
    (kind: 'pos' | 'let') => {
      if (phase !== 'playing') return
      if (kind === 'pos') {
        pressed.current.pos = true
        setPosPressed(true)
      } else {
        pressed.current.let = true
        setLetPressed(true)
      }
    },
    [phase],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === 'a' || e.key === 'A') press('pos')
      if (e.key === 'l' || e.key === 'L') press('let')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  return (
    <div className="flex flex-col gap-6">
      <RoundBar round={engine.round} roundsTotal={engine.roundsTotal} level={n} levelLabel={meta.levelLabel} />

      {phase === 'ready' && (
        <Stage>
          <Prompt>
            Watch the grid and {useAudio ? 'listen to' : 'watch'} the letters. Press{' '}
            <b className="text-fg">Position</b> when the square matches the one from {n} step{n > 1 ? 's' : ''} back,{' '}
            <b className="text-fg">Letter</b> when the letter matches. Both can match at once.
          </Prompt>
          <button
            onClick={() => setPhase('countdown')}
            className="rounded-2xl bg-iris-500 px-8 py-3.5 font-display text-lg font-medium text-white transition-all hover:bg-iris-400 active:scale-95"
          >
            Start round
          </button>
          <p className="text-xs text-fg-faint">Keyboard: A = position · L = letter</p>
        </Stage>
      )}

      {phase === 'countdown' && (
        <Stage>
          <Countdown onDone={startRound} />
        </Stage>
      )}

      {phase === 'playing' && (
        <Stage>
          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: 9 }, (_, i) => (
              <div
                key={i}
                className={`flex h-20 w-20 items-center justify-center rounded-2xl border transition-all duration-150 sm:h-24 sm:w-24 ${
                  activeCell === i
                    ? 'scale-[1.03] border-iris-300 bg-gradient-to-br from-iris-400 to-sky-400 shadow-[0_0_36px_rgba(124,108,245,0.55)]'
                    : 'border-white/10 bg-white/[0.04]'
                }`}
              >
                {i === 4 && !useAudio && shownLetter && (
                  <span className="font-display text-4xl font-bold text-fg">{shownLetter}</span>
                )}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <MatchButton label="Position" hotkey="A" pressed={posPressed} tint={posTint} onPress={() => press('pos')} />
            <span className="w-16 text-center text-sm tabular-nums text-fg-faint">
              {trial + 1} / {trials}
            </span>
            <MatchButton label="Letter" hotkey="L" pressed={letPressed} tint={letTint} onPress={() => press('let')} />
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

function MatchButton({
  label,
  hotkey,
  pressed,
  tint,
  onPress,
}: {
  label: string
  hotkey: string
  pressed: boolean
  tint: 'good' | 'bad' | null
  onPress: () => void
}) {
  const cls = tint === 'good'
    ? 'border-mint-400/70 bg-mint-400/15'
    : tint === 'bad'
      ? 'border-rose-400/70 bg-rose-400/15'
      : pressed
        ? 'border-iris-400/80 bg-iris-500/30'
        : 'border-white/12 bg-white/5 hover:border-iris-400/40'
  return (
    <button
      onPointerDown={onPress}
      onClick={onPress}
      className={`w-36 rounded-2xl border px-5 py-4 font-display text-lg font-medium text-fg transition-all active:scale-95 ${cls}`}
    >
      {label}
      <span className="ml-2 rounded-md border border-white/15 px-1.5 py-0.5 text-xs text-fg-faint">{hotkey}</span>
    </button>
  )
}
