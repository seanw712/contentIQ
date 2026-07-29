import type { ComponentType } from 'react'
import type { ExerciseId } from '../lib/types'
import type { ExerciseProps } from './engine'
import DualNBack from './DualNBack'
import OperationSpan from './OperationSpan'
import SymmetrySpan from './SymmetrySpan'
import CorsiBlocks from './CorsiBlocks'
import DigitSpanBackward from './DigitSpanBackward'
import RunningSpan from './RunningSpan'
import KeepTrack from './KeepTrack'
import MatrixSpan from './MatrixSpan'

export const EXERCISE_COMPONENTS: Record<ExerciseId, ComponentType<ExerciseProps>> = {
  'dual-n-back': DualNBack,
  'operation-span': OperationSpan,
  'symmetry-span': SymmetrySpan,
  'corsi-backward': CorsiBlocks,
  'digit-span-backward': DigitSpanBackward,
  'running-span': RunningSpan,
  'keep-track': KeepTrack,
  'matrix-span': MatrixSpan,
}
