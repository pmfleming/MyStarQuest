import './choiceFeedback.css'

/** How a "pick one tile" answer is currently being marked. */
export type ChoiceFeedbackState = 'idle' | 'correct' | 'wrong'

/** Delays shared by every "pick one tile" guessing game. */
export const CHOICE_FEEDBACK_TIMING = {
  /** A right answer pops green, then the game moves on. */
  correctMs: 900,
  /** A wrong answer shakes and flies away; equals the 700ms animation in choiceFeedback.css. */
  wrongMs: 700,
  /** After the third mistake, the failure outcome follows. */
  failureMs: 1400,
} as const

/** The attribute that colours and animates a tile; nothing while idle. */
export const choiceFeedbackAttribute = (
  state: ChoiceFeedbackState
): { 'data-choice-feedback'?: Exclude<ChoiceFeedbackState, 'idle'> } =>
  state === 'idle' ? {} : { 'data-choice-feedback': state }
