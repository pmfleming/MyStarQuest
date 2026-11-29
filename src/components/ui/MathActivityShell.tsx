import type { ActionFeedbackState } from './ActionFeedback'
import type { ReactNode } from 'react'
import type { ActivityChoreProps } from './ActivityControls'
import { ActivityOutcomeShell, ActivitySetupControls } from './ActivityControls'

type MathActivityShellProps = Pick<
  ActivityChoreProps,
  | 'theme'
  | 'totalProblems'
  | 'starReward'
  | 'isEditable'
  | 'onAdjustProblems'
  | 'onStarsChange'
  | 'completionImage'
  | 'failureImage'
> & {
  challenge: {
    persistence?: ActionFeedbackState
    isSetup: boolean
    isFinished: boolean
    isSuccessState: boolean
  }
  animationStyles: string
  difficultyControl?: ReactNode
  children: ReactNode
}

const MathActivityShell = ({
  isEditable = true,
  challenge: { isSetup, isFinished, isSuccessState, persistence },
  animationStyles,
  difficultyControl,
  children,
  ...props
}: MathActivityShellProps) => (
  <ActivityOutcomeShell
    {...props}
    isFinished={isFinished}
    isSuccessState={isSuccessState}
    persistence={persistence}
  >
    <style>{animationStyles}</style>
    <ActivitySetupControls
      {...props}
      isSetup={isSetup}
      previousAriaLabel="Fewer puzzles"
      nextAriaLabel="More puzzles"
      isEditable={isEditable}
      beforeProblemControl={difficultyControl}
    />
    {children}
  </ActivityOutcomeShell>
)

export default MathActivityShell
