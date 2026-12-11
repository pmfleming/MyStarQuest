import { useTimeouts } from '../../hooks/useTimeouts'
import { useActivityPersistence } from '../../hooks/useActivityPersistence'
import { useCallback, useEffect, useMemo, useState } from 'react'
import animalCollection from '../../data/creatureCollections/animals'
import type {
  CatalogAnimal,
  CreatureCollection,
} from '../../data/creatureCollections/types'
import {
  getActivityMistakeUpdate,
  getActivityOutcome,
  type ActivityResult,
} from '../../lib/activityOutcome'
import { preloadImage } from '../../lib/imageLoading'
import { shuffle } from '../../lib/shuffle'
import type { ActivityChoreProps } from '../ui/ActivityControls'
import { useCreatureCollection } from './useCreatureCollection'
import { CHOICE_FEEDBACK_TIMING } from '../ui/choiceFeedback'

export type AnimalMode = 'learn' | 'solo' | 'together'
export type AnimalDifficulty = 'easy' | 'hard'
export type CountryClue = 'outline' | 'capital'
export type CountryAnswer = 'name' | 'flag' | 'capital'
const MIN_PROBLEMS = 1
const MAX_PROBLEMS = 9
const getActiveAnimalOrder = (
  mode: AnimalMode,
  catalog: CatalogAnimal[],
  shuffledOrder: CatalogAnimal[],
  itemLimit: number
) => (mode === 'learn' ? catalog : shuffledOrder.slice(0, itemLimit))

type RoundState = {
  animalIndex: number
  leavingChoice: string | null
  dismissedChoices: string[]
  answeredCorrectly: boolean
  isGenericLearnAbilityShown: boolean
}
const EMPTY_ROUND: RoundState = {
  animalIndex: 0,
  leavingChoice: null,
  dismissedChoices: [],
  answeredCorrectly: false,
  isGenericLearnAbilityShown: false,
}

// Catalog loading, order and answer choices stay independent of round feedback.
function useAnimalCatalog(
  mode: AnimalMode,
  totalProblems: number,
  animalIndex: number,
  distinctCapitals: boolean,
  onReset: () => void
) {
  const [animalOrder, setAnimalOrder] = useState(() =>
    shuffle(animalCollection.catalog)
  )
  const resetCatalog = useCallback(
    (catalog: CatalogAnimal[]) => {
      setAnimalOrder(shuffle(catalog))
      onReset()
    },
    [onReset]
  )
  const {
    data: { catalog, getTeachingFacts },
    ...collection
  } = useCreatureCollection(resetCatalog)
  const itemLimit = Math.min(
    Math.max(totalProblems, MIN_PROBLEMS),
    MAX_PROBLEMS,
    catalog.length
  )
  const activeAnimalOrder = getActiveAnimalOrder(
    mode,
    catalog,
    animalOrder,
    itemLimit
  )
  const animal = activeAnimalOrder[animalIndex]
  const nextAnimal = activeAnimalOrder[animalIndex + 1]
  const isLastAnimal = animalIndex + 1 >= activeAnimalOrder.length
  const letterIndexes = useMemo(() => {
    const indexes = new Map<string, number>()
    catalog.forEach((creature, index) => {
      const letter = creature.name.charAt(0).toUpperCase()
      if (!indexes.has(letter)) indexes.set(letter, index)
    })
    return indexes
  }, [catalog])

  const answerChoices = useMemo(() => {
    if (!animal) return []
    let alternatives = shuffle(
      catalog.filter(
        (candidate) =>
          candidate.name !== animal.name &&
          !(
            animal.kind === 'teenieping' &&
            candidate.kind === 'teenieping' &&
            candidate.identity === animal.identity
          )
      )
    )
    if (animal.kind === 'country' && distinctCapitals) {
      const capitals = new Set([animal.capital])
      alternatives = alternatives.filter((candidate) => {
        if (candidate.kind !== 'country' || capitals.has(candidate.capital))
          return false
        capitals.add(candidate.capital)
        return true
      })
    }
    return shuffle([animal, ...alternatives.slice(0, 2)])
  }, [animal, catalog, distinctCapitals])

  return {
    ...collection,
    catalog,
    getTeachingFacts,
    animal,
    nextAnimal,
    isLastAnimal,
    letterIndexes,
    answerChoices,
    resetCatalog,
  }
}

export function useAnimalSession({
  theme,
  totalProblems,
  isRunning,
  isCompleted = false,
  isFailed = false,
  onComplete,
  onExit,
  onFail,
  failureModeEnabled = true,
}: ActivityChoreProps) {
  const {
    complete,
    fail,
    feedback: persistence,
  } = useActivityPersistence({ onComplete, onFail })
  const [mode, setMode] = useState<AnimalMode>('learn')
  const [difficulty, setDifficulty] = useState<AnimalDifficulty>('easy')
  const [countryClue, setCountryClue] = useState<CountryClue>('outline')
  const [countryAnswer, setCountryAnswer] = useState<CountryAnswer>('name')
  const [results, setResults] = useState<ActivityResult[]>([])
  const [round, setRound] = useState(EMPTY_ROUND)
  const { animalIndex, leavingChoice, dismissedChoices, answeredCorrectly } =
    round
  const { schedule, cancel } = useTimeouts()

  const resetPlayState = useCallback(() => {
    cancel()
    setResults([])
    setRound(EMPTY_ROUND)
  }, [cancel])
  const moveAnimal = useCallback(
    (delta: number) => {
      setRound((previous) => ({
        ...EMPTY_ROUND,
        animalIndex: Math.max(0, previous.animalIndex + delta),
        isGenericLearnAbilityShown:
          mode === 'learn' && previous.isGenericLearnAbilityShown,
      }))
    },
    [mode]
  )
  const {
    collection,
    collectionError,
    isCollectionLoading,
    catalog,
    getTeachingFacts,
    animal,
    nextAnimal,
    isLastAnimal,
    letterIndexes,
    answerChoices,
    resetCatalog,
    changeCollection: selectCollection,
  } = useAnimalCatalog(
    mode,
    totalProblems,
    animalIndex,
    countryClue === 'capital' || countryAnswer === 'capital',
    resetPlayState
  )
  const isSetup = !isRunning && !isCompleted
  const { isSuccessState, isFinished } = getActivityOutcome({
    isCompleted,
    isFailed,
    failureModeEnabled,
    results,
  })

  const selectLetter = (letter: string) => {
    if (mode !== 'learn' || !isRunning || isFinished) return
    const index = letterIndexes.get(letter)
    if (index !== undefined) {
      setRound((previous) => ({
        ...EMPTY_ROUND,
        animalIndex: index,
        isGenericLearnAbilityShown: previous.isGenericLearnAbilityShown,
      }))
    }
  }

  useEffect(() => {
    if (!isRunning || isFinished || !nextAnimal) return
    // Warm only the next round, with low fetch priority so current art wins.
    preloadImage(nextAnimal.image)
    for (const fact of getTeachingFacts(nextAnimal, theme.id)) {
      if (fact.illustration) preloadImage(fact.illustration)
    }
  }, [getTeachingFacts, isFinished, isRunning, nextAnimal, theme.id])

  const collectionLocked = isRunning && mode !== 'learn'
  const changeCollection = (next: CreatureCollection) => {
    if (!collectionLocked || next === collection) selectCollection(next)
  }

  useEffect(() => {
    if (!isRunning && !isCompleted) {
      const frame = requestAnimationFrame(() => resetCatalog(catalog))
      return () => cancelAnimationFrame(frame)
    }
  }, [catalog, isCompleted, isRunning, resetCatalog])

  const finishAnimal = () => {
    setResults((previous) => [...previous, 'correct'])
    if (isLastAnimal) complete()
    else moveAnimal(1)
  }

  const exitUnscoredMode = onExit ?? complete

  const showNextUnscoredAnimal = () => {
    if (isLastAnimal) {
      exitUnscoredMode()
      return
    }
    moveAnimal(1)
  }

  useEffect(() => cancel, [cancel, isRunning, isCompleted, mode])

  const handleSoloChoice = (choice: CatalogAnimal) => {
    if (!isRunning || isFinished || mode !== 'solo' || !animal) return

    if (
      answeredCorrectly ||
      leavingChoice ||
      dismissedChoices.includes(choice.name)
    )
      return

    if (choice.name === animal.name) {
      setRound((previous) => ({ ...previous, answeredCorrectly: true }))
      schedule(finishAnimal, CHOICE_FEEDBACK_TIMING.correctMs)
      return
    }

    setRound((previous) => ({ ...previous, leavingChoice: choice.name }))
    const mistake = getActivityMistakeUpdate(results, failureModeEnabled)
    setResults(mistake.nextResults)

    if (mistake.shouldFail) {
      // Keep the leaving choice set so every answer stays locked until failure.
      schedule(fail, CHOICE_FEEDBACK_TIMING.failureMs)
      return
    }

    schedule(() => {
      setRound((previous) => ({
        ...previous,
        dismissedChoices: [...previous.dismissedChoices, choice.name],
        leavingChoice: null,
      }))
    }, CHOICE_FEEDBACK_TIMING.wrongMs)
  }

  return {
    persistence,
    collection,
    collectionError,
    isCollectionLoading,
    collectionLocked,
    changeCollection,
    mode,
    setMode: (next: AnimalMode) => {
      if (next === mode) return
      resetPlayState()
      setMode(next)
    },
    difficulty,
    setDifficulty,
    setCountryClue: (clue: CountryClue) => {
      setCountryClue(clue)
      if (clue === 'capital' && countryAnswer === 'capital')
        setCountryAnswer('name')
    },
    setCountryAnswer,
    results,
    isSetup,
    isSuccessState,
    isFinished,
    animal,
    playProps: {
      ...round,
      getTeachingFacts,
      mode,
      difficulty,
      countryClue,
      countryAnswer,
      animalIndex,
      isLastAnimal,
      answerChoices,
      onPrevious: () => moveAnimal(-1),
      onNext: showNextUnscoredAnimal,
      availableLetters: [...letterIndexes.keys()],
      onSelectLetter: selectLetter,
      onSoloChoice: handleSoloChoice,
      onToggleLearnAbility: () =>
        setRound((previous) => ({
          ...previous,
          isGenericLearnAbilityShown: !previous.isGenericLearnAbilityShown,
        })),
    },
  }
}
