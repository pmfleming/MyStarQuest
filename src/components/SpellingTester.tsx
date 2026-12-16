import { useActivityPersistence } from '../hooks/useActivityPersistence'
import { useTimeouts } from '../hooks/useTimeouts'
import { shuffle } from '../lib/shuffle'
import type { CSSProperties } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import animalsSetIcon from '../assets/global/cat-camel-cow.webp'
import teenieSetIcon from '../assets/global/teenieping.webp'
import pokemonSetIcon from '../assets/pokemon/pikachu.webp'
import {
  getPictureWordImage,
  getSharedPictureOptions,
} from '../data/pictureWordSets'
import GamePicture from './ui/GamePicture'
import {
  SPELLING_WORD_SETS,
  type SpellingWordSetId,
} from '../data/spellingAssets'
import {
  getActivityMistakeUpdate,
  getActivityOutcome,
  getVisibleActivityResults,
  type ActivityResult,
} from '../lib/activityOutcome'
import { preloadImage } from '../lib/imageLoading'
import { pickUnseenProblem, useProblemHistory } from '../lib/useProblemHistory'
import { getThemeAsset } from '../ui/themeAssets'
import {
  ActivityOutcomeShell,
  ActivityPlayArea,
  ActivitySetupControls,
  type ActivityChoreProps,
} from './ui/ActivityControls'
import LetterCaseControl, { type LetterCase } from './ui/LetterCaseControl'
import SegmentedChoiceControl, {
  type SegmentedChoiceOption,
} from './ui/SegmentedChoiceControl'
import {
  CHOICE_FEEDBACK_TIMING,
  choiceFeedbackAttribute,
  type ChoiceFeedbackState,
} from './ui/choiceFeedback'

// Each right letter moves on faster than a whole word, so long words keep pace.
const NEXT_LETTER_DELAY_MS = 450

const UPPERCASE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

const isSeparator = (letter: string | undefined) =>
  letter === ' ' || letter === '-'

type SpellingAnimal = {
  name: string
  image: string
}

type LetterChoice = {
  id: string
  letter: string
  state: ChoiceFeedbackState
}

const getSpellingSetOptions = (
  theme: SpellingTheme
): SegmentedChoiceOption<SpellingWordSetId>[] => [
  { value: 'teenie', label: 'Teenie', icon: teenieSetIcon },
  { value: 'animals', label: 'Animals', icon: animalsSetIcon },
  { value: 'pokemon', label: 'Pokémon', icon: pokemonSetIcon },
  ...getSharedPictureOptions(theme.id),
]

const getRequiredItem = <T,>(
  items: readonly T[],
  index: number,
  description: string
): T => {
  const item = items[index]
  if (item === undefined) throw new Error(`Missing ${description}`)
  return item
}

const pickRandomItem = <T,>(items: readonly T[], description: string): T =>
  getRequiredItem(items, Math.floor(Math.random() * items.length), description)

const makeChoiceId = (letter: string, index: number) =>
  `${letter}-${index}-${Math.random().toString(36).slice(2)}`

const generateChoices = (
  targetLetter: string,
  letterCase: LetterCase
): LetterChoice[] => {
  const choices = [targetLetter]
  const letters =
    letterCase === 'upper'
      ? UPPERCASE_LETTERS
      : UPPERCASE_LETTERS.map((letter) => letter.toLowerCase())
  const distractors = letters.filter((letter) => letter !== targetLetter)

  while (choices.length < 3) {
    const next = pickRandomItem(distractors, 'spelling distractor')
    if (!choices.includes(next)) choices.push(next)
  }

  return shuffle(choices).map((letter, index) => ({
    id: makeChoiceId(letter, index),
    letter,
    state: 'idle',
  }))
}

const getAnimalLetters = (animal: SpellingAnimal, letterCase: LetterCase) =>
  (letterCase === 'upper'
    ? animal.name.toUpperCase()
    : animal.name.toLowerCase()
  ).split('')

type SpellingTheme = ActivityChoreProps['theme']

const updateChoiceState = (
  choices: LetterChoice[],
  choiceId: string,
  state: LetterChoice['state']
) => choices.map((item) => (item.id === choiceId ? { ...item, state } : item))

const getChoiceButtonStyle = (
  choice: LetterChoice,
  theme: SpellingTheme
): CSSProperties => {
  // The idle look; right/wrong feedback comes from the shared data attribute.
  return {
    maxWidth: 92,
    background: theme.colors.surface,
    borderRadius: 24,
    border: `4px solid ${theme.colors.accent}`,
    color: theme.colors.primary,
    fontFamily: theme.fonts.heading,
    fontSize: '2.1rem',
    fontWeight: 900,
    boxShadow: `0 6px 0 ${theme.colors.accent}88`,
    cursor: choice.state === 'idle' ? 'pointer' : 'default',
  }
}

type SpellingPictureProps = {
  animal: SpellingAnimal
  theme: SpellingTheme
  flag: boolean
}

const SpellingPicture = ({ animal, theme, flag }: SpellingPictureProps) => (
  <div
    className="relative flex w-full items-center justify-center overflow-hidden"
    style={{
      aspectRatio: '4 / 3',
      background: theme.colors.surface,
      borderRadius: 24,
      border: `4px solid ${theme.colors.accent}44`,
      padding: 12,
      boxSizing: 'border-box',
    }}
  >
    <GamePicture
      flag={flag}
      src={getPictureWordImage(animal.image, theme.id)}
      alt={animal.name}
      decoding="async"
      fetchPriority="high"
      className="h-full w-full object-contain"
    />
  </div>
)

type SpellingWordTilesProps = {
  animalName: string
  letters: string[]
  spelledCount: number
  choices: LetterChoice[]
  theme: SpellingTheme
}

const SpellingWordTiles = ({
  animalName,
  letters,
  spelledCount,
  choices,
  theme,
}: SpellingWordTilesProps) => (
  <div
    className="flex w-full flex-wrap items-center justify-center"
    style={{ gap: 8, minHeight: 54 }}
    aria-label={animalName}
  >
    {letters.map((letter, index) => {
      if (isSeparator(letter)) {
        return (
          <span
            key={index}
            aria-hidden="true"
            className="w-3 text-2xl font-bold"
          >
            {letter}
          </span>
        )
      }
      const isRevealed = index < spelledCount
      const isCurrent =
        index === spelledCount &&
        choices.some(
          (choice) => choice.letter === letter && choice.state === 'correct'
        )

      return (
        <div
          key={`${animalName}-${index}`}
          className="flex items-center justify-center"
          style={{
            width: 44,
            height: 52,
            borderRadius: 16,
            border: `3px solid ${theme.colors.accent}`,
            background:
              isRevealed || isCurrent
                ? `${theme.colors.primary}18`
                : theme.colors.surface,
            color: theme.colors.primary,
            fontFamily: theme.fonts.heading,
            fontSize: 30,
            fontWeight: 900,
            boxShadow: `0 4px 0 ${theme.colors.accent}66`,
            transition: 'transform 0.18s ease',
            transform: isCurrent ? 'scale(1.08)' : undefined,
          }}
        >
          {isRevealed || isCurrent ? letter : ''}
        </div>
      )
    })}
  </div>
)

type SpellingChoiceButtonsProps = {
  choices: LetterChoice[]
  isFailurePending: boolean
  theme: SpellingTheme
  onChoice: (choice: LetterChoice) => void
}

const SpellingChoiceButtons = ({
  choices,
  isFailurePending,
  theme,
  onChoice,
}: SpellingChoiceButtonsProps) => {
  // Every tile is locked while one of them is showing right/wrong feedback.
  const locked =
    isFailurePending || choices.some((choice) => choice.state !== 'idle')

  return (
    <div
      className="flex w-full justify-center"
      style={{ gap: 12, marginTop: 8, minHeight: 88 }}
    >
      {choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          onClick={() => onChoice(choice)}
          disabled={locked}
          className="flex aspect-square flex-1 items-center justify-center"
          style={getChoiceButtonStyle(choice, theme)}
          {...choiceFeedbackAttribute(choice.state)}
        >
          {choice.letter}
        </button>
      ))}
    </div>
  )
}

const SpellingTester = ({
  theme,
  totalProblems,
  starReward,
  isRunning,
  isEditable = true,
  isCompleted = false,
  isFailed = false,
  onAdjustProblems,
  onStarsChange,
  onComplete,
  onFail,
  completionImage,
  failureImage,
  failureModeEnabled = true,
}: ActivityChoreProps) => {
  const {
    complete,
    fail,
    feedback: persistence,
  } = useActivityPersistence({ onComplete, onFail })
  const [letterCase, setLetterCase] = useState<LetterCase>('lower')
  const [problemIndex, setProblemIndex] = useState(0)
  const [currentAnimal, setCurrentAnimal] = useState<SpellingAnimal | null>(
    null
  )
  const [spelledCount, setSpelledCount] = useState(0)
  const [choices, setChoices] = useState<LetterChoice[]>([])
  const [resultHistory, setResultHistory] = useState<ActivityResult[]>([])
  const [isFailurePending, setIsFailurePending] = useState(false)
  const [spellingSet, setSpellingSet] = useState<SpellingWordSetId>('teenie')
  const spellingWords = SPELLING_WORD_SETS[spellingSet]
  const { isSeen, markSeen, clearHistory } = useProblemHistory([
    spellingSet,
    letterCase,
  ])
  const queuedAnimal = useRef<SpellingAnimal | null>(null)
  const { schedule: scheduleFeedback, cancel: cancelFeedback } = useTimeouts()

  const isSetup = !isRunning && !isCompleted
  const { isSuccessState, isFinished } = getActivityOutcome({
    isCompleted,
    isFailed,
    failureModeEnabled,
    results: resultHistory,
  })

  const animalLetters = currentAnimal
    ? getAnimalLetters(currentAnimal, letterCase)
    : []
  const targetLetter = animalLetters[spelledCount]

  const resetRoundState = useCallback(() => {
    cancelFeedback()
    clearHistory()
    setProblemIndex(0)
    setCurrentAnimal(null)
    setSpelledCount(0)
    setChoices([])
    setResultHistory([])
    setIsFailurePending(false)
    queuedAnimal.current = null
  }, [cancelFeedback, clearHistory])

  const handleSpellingSetChange = useCallback(
    (nextSet: SpellingWordSetId) => {
      if (nextSet === spellingSet) return

      resetRoundState()
      setSpellingSet(nextSet)
    },
    [resetRoundState, spellingSet]
  )

  const handleLetterCaseChange = useCallback(
    (nextLetterCase: LetterCase) => {
      if (nextLetterCase === letterCase) return

      resetRoundState()
      setLetterCase(nextLetterCase)
    },
    [letterCase, resetRoundState]
  )

  const chooseAnimal = useCallback(
    (excludedName?: string) =>
      pickUnseenProblem(
        () => pickRandomItem(spellingWords, 'spelling word'),
        (animal) =>
          animal.name === excludedName ||
          isSeen(`${spellingSet}-${animal.name}`),
        20
      ),
    [isSeen, spellingSet, spellingWords]
  )

  const nextAnimal = useCallback(() => {
    const animal = queuedAnimal.current ?? chooseAnimal()
    queuedAnimal.current = null

    markSeen(`${spellingSet}-${animal.name}`)
    setCurrentAnimal(animal)
    setSpelledCount(0)
    const firstLetter = getRequiredItem(
      getAnimalLetters(animal, letterCase),
      0,
      `first letter for ${animal.name}`
    )
    setChoices(generateChoices(firstLetter, letterCase))
    setIsFailurePending(false)

    const next = chooseAnimal(animal.name)
    queuedAnimal.current = next
    preloadImage(getPictureWordImage(next.image, theme.id))
  }, [chooseAnimal, letterCase, markSeen, spellingSet, theme.id])

  useEffect(() => {
    if (isRunning && !currentAnimal) {
      const frame = requestAnimationFrame(() => {
        setProblemIndex(0)
        setResultHistory([])
        nextAnimal()
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [currentAnimal, isRunning, nextAnimal])

  useEffect(() => {
    if (!isRunning && !isCompleted) {
      const frame = requestAnimationFrame(resetRoundState)
      return () => cancelAnimationFrame(frame)
    }
  }, [isCompleted, isRunning, resetRoundState])

  const handleChoice = (choice: LetterChoice) => {
    if (!currentAnimal || !targetLetter || isFailurePending) return
    if (choices.some((item) => item.state !== 'idle')) return

    if (choice.letter === targetLetter) {
      let nextSpelledCount = spelledCount + 1
      while (isSeparator(animalLetters[nextSpelledCount])) nextSpelledCount++
      setChoices((previous) =>
        updateChoiceState(previous, choice.id, 'correct')
      )

      scheduleFeedback(() => {
        setSpelledCount(nextSpelledCount)

        if (nextSpelledCount >= animalLetters.length) {
          setResultHistory((previous) => [...previous, 'correct'])

          scheduleFeedback(() => {
            if (problemIndex + 1 >= totalProblems) {
              complete()
            } else {
              setProblemIndex((index) => index + 1)
              nextAnimal()
            }
          }, CHOICE_FEEDBACK_TIMING.correctMs)
          return
        }

        const nextLetter = getRequiredItem(
          animalLetters,
          nextSpelledCount,
          `letter ${nextSpelledCount + 1}`
        )
        setChoices(generateChoices(nextLetter, letterCase))
      }, NEXT_LETTER_DELAY_MS)
      return
    }

    const mistake = getActivityMistakeUpdate(resultHistory, failureModeEnabled)
    setResultHistory(mistake.nextResults)
    setChoices((previous) => updateChoiceState(previous, choice.id, 'wrong'))

    if (mistake.shouldFail) {
      setIsFailurePending(true)
      scheduleFeedback(() => {
        fail()
      }, CHOICE_FEEDBACK_TIMING.failureMs)
      return
    }

    scheduleFeedback(() => {
      setChoices((previous) => previous.filter((item) => item.id !== choice.id))
    }, CHOICE_FEEDBACK_TIMING.wrongMs)
  }

  return (
    <ActivityOutcomeShell
      persistence={persistence}
      isFinished={isFinished}
      isSuccessState={isSuccessState}
      completionImage={completionImage}
      failureImage={failureImage}
      successAlt="Great spelling!"
      failureAlt="Keep trying!"
      className="flex w-full flex-col items-center"
    >
      <ActivitySetupControls
        isSetup={isSetup}
        theme={theme}
        totalProblems={totalProblems}
        onAdjustProblems={onAdjustProblems}
        starReward={starReward}
        onStarsChange={onStarsChange}
        previousAriaLabel="Fewer words"
        nextAriaLabel="More words"
        beforeProblemControl={
          <div className="flex w-full flex-col" style={{ gap: 8 }}>
            <SegmentedChoiceControl
              theme={theme}
              value={spellingSet}
              options={getSpellingSetOptions(theme)}
              onChange={handleSpellingSetChange}
              ariaLabel="Spelling pictures"
            />
            <LetterCaseControl
              theme={theme}
              value={letterCase}
              onChange={handleLetterCaseChange}
            />
          </div>
        }
        isEditable={isEditable}
        starMax={10}
      />

      {isRunning && currentAnimal && (
        <ActivityPlayArea
          theme={theme}
          results={getVisibleActivityResults(resultHistory, failureModeEnabled)}
          correctIcon={getThemeAsset(theme.id, 'quizCorrectImage')}
          incorrectIcon={getThemeAsset(theme.id, 'quizIncorrectImage')}
          hideAlt
        >
          <SpellingPicture
            animal={currentAnimal}
            theme={theme}
            flag={spellingSet === 'countries'}
          />
          <SpellingWordTiles
            animalName={currentAnimal.name}
            letters={animalLetters}
            spelledCount={spelledCount}
            choices={choices}
            theme={theme}
          />
          <SpellingChoiceButtons
            choices={choices}
            isFailurePending={isFailurePending}
            theme={theme}
            onChoice={handleChoice}
          />
        </ActivityPlayArea>
      )}
    </ActivityOutcomeShell>
  )
}

export default SpellingTester
