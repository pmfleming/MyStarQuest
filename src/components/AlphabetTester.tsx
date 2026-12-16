import { useCallback, useRef, useState, type CSSProperties } from 'react'
import { useActivityChallenge } from '../hooks/useActivityChallenge'
import { preloadImage } from '../lib/imageLoading'
import {
  generateAlphabetProblem,
  type AlphabetPictureSet,
  type LetterPosition,
} from '../data/alphabetProblems'
import {
  getPictureWordImage,
  getSharedPictureOptions,
} from '../data/pictureWordSets'
import GamePicture from './ui/GamePicture'
import animalsIcon from '../assets/animals/lion.webp'
import mixedIcon from '../assets/global/cat-camel-cow.webp'
import SegmentedChoiceControl from './ui/SegmentedChoiceControl'
import { pickUnseenProblem, useProblemHistory } from '../lib/useProblemHistory'
import { getThemeAsset } from '../ui/themeAssets'
import {
  ActivityOutcomeShell,
  ActivityPlayArea,
  ActivitySetupControls,
  type ActivityChoreProps,
} from './ui/ActivityControls'
import LetterCaseControl, { type LetterCase } from './ui/LetterCaseControl'
import LetterPositionIcon from './ui/LetterPositionIcon'
import {
  CHOICE_FEEDBACK_TIMING,
  choiceFeedbackAttribute,
} from './ui/choiceFeedback'

const EMPTY_PROBLEM: ReturnType<typeof generateAlphabetProblem> = {
  letter: '',
  image: '',
  choices: [],
  maskedWord: '',
  key: '',
}

type Theme = ActivityChoreProps['theme']

// The idle look; right/wrong feedback comes from the shared data attribute.
const choiceStyle = (theme: Theme): CSSProperties => ({
  maxWidth: 100,
  background: theme.colors.surface,
  borderRadius: 24,
  border: `4px solid ${theme.colors.accent}`,
  fontFamily: theme.fonts.heading,
  fontSize: '2rem',
  fontWeight: 900,
  color: theme.colors.primary,
  boxShadow: `0 6px 0 ${theme.colors.accent}88`,
  transition: 'all 0.1s ease',
  cursor: 'pointer',
})

/** A setting's current value and its setter, as useState returns them. */
type Setting<T> = [T, (value: T) => void]

function AlphabetSetupOptions({
  theme,
  position: [position, onPositionChange],
  pictureSet: [pictureSet, onPictureSetChange],
  letterCase: [letterCase, onLetterCaseChange],
}: {
  theme: Theme
  position: Setting<LetterPosition>
  pictureSet: Setting<AlphabetPictureSet>
  letterCase: Setting<LetterCase>
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      <SegmentedChoiceControl<LetterPosition>
        theme={theme}
        value={position}
        options={[
          {
            value: 'first',
            label: 'First letter',
            symbol: <LetterPositionIcon position="first" themeId={theme.id} />,
          },
          {
            value: 'anywhere',
            label: 'Anywhere',
            symbol: (
              <LetterPositionIcon position="anywhere" themeId={theme.id} />
            ),
          },
        ]}
        showSymbolLabels={false}
        onChange={(next) => {
          if (next === 'anywhere' && pictureSet === 'mixed')
            onPictureSetChange('animals')
          onPositionChange(next)
        }}
        ariaLabel="Missing letter position"
      />
      <SegmentedChoiceControl<AlphabetPictureSet>
        theme={theme}
        value={pictureSet}
        options={[
          ...(position === 'first'
            ? [
                {
                  value: 'mixed' as const,
                  label: 'Mixed pictures',
                  icon: mixedIcon,
                },
              ]
            : []),
          { value: 'animals', label: 'Animals', icon: animalsIcon },
          ...getSharedPictureOptions(theme.id),
        ]}
        onChange={onPictureSetChange}
        ariaLabel="Alphabet pictures"
      />
      <LetterCaseControl
        theme={theme}
        value={letterCase}
        onChange={onLetterCaseChange}
      />
    </div>
  )
}

const AlphabetTester = (props: ActivityChoreProps) => {
  const {
    theme,
    totalProblems,
    isRunning,
    isCompleted = false,
    isFailed = false,
    onComplete,
    onFail,
    failureModeEnabled = true,
  } = props
  const [letterCase, setLetterCase] = useState<LetterCase>('lower')
  const [pictureSet, setPictureSet] = useState<AlphabetPictureSet>('mixed')
  const [position, setPosition] = useState<LetterPosition>('first')
  const [
    {
      letter: currentTarget,
      image: currentImage,
      choices: currentChoices,
      maskedWord,
    },
    setProblem,
  ] = useState(EMPTY_PROBLEM)
  const { isSeen, drawProblem, clearHistory } = useProblemHistory([
    letterCase,
    pictureSet,
    position,
  ])
  const [wrongChoice, setWrongChoice] = useState<string | null>(null)
  const [dismissedChoices, setDismissedChoices] = useState<string[]>([])
  const queuedProblem = useRef<ReturnType<
    typeof generateAlphabetProblem
  > | null>(null)

  const nextProblem = useCallback(() => {
    const generate = () => generateAlphabetProblem(pictureSet, position)
    const generateCurrent = () => {
      const problem = queuedProblem.current ?? generate()
      queuedProblem.current = null
      return problem
    }
    const p = drawProblem(generateCurrent, (problem) => problem.key)
    setProblem(p)
    setWrongChoice(null)
    setDismissedChoices([])

    const next = pickUnseenProblem(
      generate,
      (problem) => problem.key === p.key || isSeen(problem.key)
    )
    queuedProblem.current = next
    preloadImage(getPictureWordImage(next.image, theme.id))
  }, [isSeen, drawProblem, pictureSet, position, theme.id])

  const resetProblem = useCallback(() => {
    clearHistory()
    setProblem(EMPTY_PROBLEM)
    setWrongChoice(null)
    setDismissedChoices([])
    queuedProblem.current = null
  }, [clearHistory])

  const {
    resultHistory,
    isSetup,
    isSuccessState,
    persistence,
    isFinished,
    isCorrect,
    isWrong,
    isFailurePending,
    submitAnswer,
    resetFeedback,
  } = useActivityChallenge({
    isRunning,
    isCompleted,
    isFailed: failureModeEnabled && isFailed,
    totalProblems,
    onComplete,
    onFail,
    failureModeEnabled,
    canStart: !currentTarget,
    onStart: nextProblem,
    onReset: resetProblem,
    timing: CHOICE_FEEDBACK_TIMING,
  })

  const handleChoice = (selectedLetter: string) => {
    if (isCorrect || isWrong || isFailurePending) return
    if (dismissedChoices.includes(selectedLetter)) return
    const isRight = selectedLetter === currentTarget
    setWrongChoice(selectedLetter)
    // The wrong tile stays rendered while it flies away, then is gone.
    if (!isRight)
      setDismissedChoices((previous) => [...previous, selectedLetter])
    submitAnswer(isRight, () => {
      resetFeedback()
      nextProblem()
    })
  }

  return (
    <ActivityOutcomeShell
      persistence={persistence}
      isFinished={isFinished}
      isSuccessState={isSuccessState}
      completionImage={props.completionImage}
      failureImage={props.failureImage}
      successAlt="Great job!"
      failureAlt="Keep trying!"
      className="flex w-full flex-col items-center"
    >
      <ActivitySetupControls
        {...props}
        isSetup={isSetup}
        previousAriaLabel="Fewer problems"
        nextAriaLabel="More problems"
        beforeProblemControl={
          <AlphabetSetupOptions
            theme={theme}
            position={[position, setPosition]}
            pictureSet={[pictureSet, setPictureSet]}
            letterCase={[letterCase, setLetterCase]}
          />
        }
        starMax={10}
      />

      {isRunning && currentTarget && (
        <ActivityPlayArea
          theme={theme}
          results={resultHistory}
          correctIcon={getThemeAsset(theme.id, 'quizCorrectImage')}
          incorrectIcon={getThemeAsset(theme.id, 'quizIncorrectImage')}
          hideAlt
        >
          {/* Prompt Image */}
          <div
            className="relative flex aspect-square w-full items-center justify-center overflow-hidden"
            style={{
              background: theme.colors.surface,
              borderRadius: 24,
              border: `4px solid ${theme.colors.accent}44`,
              padding: 12,
              boxSizing: 'border-box',
              animation: isCorrect ? 'pop-in 0.4s ease' : undefined,
            }}
          >
            <GamePicture
              flag={pictureSet === 'countries'}
              src={getPictureWordImage(currentImage, theme.id)}
              alt={
                maskedWord
                  ? 'Identify the missing letter'
                  : 'Identify the first letter'
              }
              decoding="async"
              fetchPriority="high"
              className="h-full w-full object-contain"
            />
          </div>

          {maskedWord && (
            <div
              className="w-full text-center text-3xl font-bold tracking-wider"
              style={{
                fontFamily: theme.fonts.heading,
                color: theme.colors.text,
                overflowWrap: 'anywhere',
              }}
            >
              {letterCase === 'upper' ? maskedWord : maskedWord.toLowerCase()}
            </div>
          )}

          {/* Choice Buttons */}
          <div
            className="flex w-full justify-center"
            style={{ gap: 12, marginTop: 8 }}
          >
            {currentChoices
              .filter(
                (letter) =>
                  !dismissedChoices.includes(letter) ||
                  (isWrong && letter === wrongChoice)
              )
              .map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => handleChoice(letter)}
                  disabled={isCorrect || isWrong || isFailurePending}
                  className="flex aspect-square flex-1 items-center justify-center"
                  style={choiceStyle(theme)}
                  {...choiceFeedbackAttribute(
                    isCorrect && letter === currentTarget
                      ? 'correct'
                      : isWrong && letter === wrongChoice
                        ? 'wrong'
                        : 'idle'
                  )}
                >
                  {letterCase === 'upper' ? letter : letter.toLowerCase()}
                </button>
              ))}
          </div>
        </ActivityPlayArea>
      )}

      <style>{`
        @keyframes pop-in {
          0% { transform: scale(0.9); opacity: 0.5; }
          70% { transform: scale(1.05); opacity: 1; }
          100% { transform: scale(1); }
        }
      `}</style>
    </ActivityOutcomeShell>
  )
}

export default AlphabetTester
