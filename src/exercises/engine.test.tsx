// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useBlockEngine } from './engine'
import type { BlockSummary } from './engine'
import { EXERCISE_BY_ID } from '../lib/registry'

const meta = EXERCISE_BY_ID['dual-n-back'] // 3 rounds, levels 1..9

describe('useBlockEngine', () => {
  it('completes a block through a single stale completeRound reference', () => {
    const onFinish = vi.fn<(s: BlockSummary) => void>()
    const { result } = renderHook(() => useBlockEngine(meta, 2, onFinish))
    // Capture the first-render reference, as a memoized timer chain would
    const completeRound = result.current.completeRound

    act(() => void completeRound('hold', 0.7))
    expect(result.current.round).toBe(1)
    act(() => void completeRound('hold', 0.75))
    expect(result.current.round).toBe(2)
    expect(onFinish).not.toHaveBeenCalled()
    act(() => void completeRound('up', 0.9))

    expect(onFinish).toHaveBeenCalledTimes(1)
    const summary = onFinish.mock.calls[0][0]
    expect(summary.levelAfter).toBe(3)
    expect(summary.maxLevel).toBe(3)
    expect(summary.roundsWon).toBe(1)
    expect(summary.roundsTotal).toBe(3)
    expect(summary.accuracy).toBeCloseTo((0.7 + 0.75 + 0.9) / 3)
    expect(result.current.finished).toBe(true)
  })

  it('gentle 2-down/1-up: span level drops only after two consecutive misses', () => {
    const span = EXERCISE_BY_ID['operation-span'] // 4 rounds, gentleDown: true
    const onFinish = vi.fn<(s: BlockSummary) => void>()
    const { result } = renderHook(() => useBlockEngine(span, 4, onFinish))
    act(() => void result.current.completeRound('down', 0.5))
    expect(result.current.level).toBe(4) // first miss holds
    expect(result.current.lastOutcome).toBe('hold')
    act(() => void result.current.completeRound('down', 0.5))
    expect(result.current.level).toBe(3) // second consecutive miss steps down
    act(() => void result.current.completeRound('up', 1))
    expect(result.current.level).toBe(4) // success resets the fail streak...
    act(() => void result.current.completeRound('down', 0.5))
    expect(result.current.level).toBe(4) // ...so a single miss holds again
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('n-back (gentleDown: false) still steps down immediately', () => {
    const onFinish = vi.fn()
    const { result } = renderHook(() => useBlockEngine(meta, 3, onFinish))
    act(() => void result.current.completeRound('down', 0.3))
    expect(result.current.level).toBe(2)
  })

  it('ignores calls after the block finished and clamps levels to bounds', () => {
    const onFinish = vi.fn()
    const { result } = renderHook(() => useBlockEngine(meta, 1, onFinish))
    act(() => void result.current.completeRound('down', 0.2))
    expect(result.current.level).toBe(1) // clamped at minLevel
    act(() => void result.current.completeRound('down', 0.2))
    act(() => void result.current.completeRound('down', 0.2))
    expect(onFinish).toHaveBeenCalledTimes(1)
    // A stray extra call (late timer) must not double-fire onFinish
    act(() => void result.current.completeRound('up', 1))
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(result.current.level).toBe(1)
  })
})
