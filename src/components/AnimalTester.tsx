import { useState, type CSSProperties, type ReactNode } from 'react'
import PicturePortrait from './animalTester/PicturePortrait'
import { usePictureGestures } from './animalTester/usePictureGestures'
import {
  useAnimalSession,
  type AnimalMode,
  type AnimalDifficulty,
  type CountryAnswer,
} from './animalTester/useAnimalSession'
import {
  COUNTRY_OPTION_IMAGES,
  CREATURE_MODE_IMAGES,
  CREATURE_COLLECTIONS,
  creatureLabel,
  creatureDisplayName,
  formatAnimalName,
} from './animalTester/modeArtwork'
import LearningNavigation from './animalTester/LearningNavigation'
import AnimalNavigationButton from './animalTester/AnimalNavigationButton'
import TrainingPhotoPortrait from './animalTester/TrainingPhotoPortrait'
import { getAnimalCardLabel } from '../data/animalCardLabels'
import { TEENIEPING_COLLECTION_AVAILABLE } from '../data/creatureCollections/availability'
import type {
  CatalogAnimal,
  VisualFact,
} from '../data/creatureCollections/types'
import { getVisibleActivityResults } from '../lib/activityOutcome'
import { uiTokens } from '../tokens'
import { getThemeAsset } from '../ui/themeAssets'
import './AnimalTester.css'
import ActionButton from './ui/ActionButton'
import {
  ActivityOutcomeShell,
  ActivityPlayArea,
  ActivitySetupControls,
  type ActivityChoreProps,
} from './ui/ActivityControls'
import CrownDifficultyControl, {
  type CrownDifficultyOption,
} from './ui/CrownDifficultyControl'
import { usePrimaryActionImage } from './ui/PrimaryActionImageContext'
import ResourceLoadingIcon from './ui/ResourceLoadingIcon'
import SegmentedChoiceControl, {
  type SegmentedChoiceOption,
} from './ui/SegmentedChoiceControl'
import { getChoiceFeedbackAnimationStyles } from './ui/activityAnimationStyles'
import { responsiveImage } from '../ui/responsiveImage'

const MODE_OPTIONS: SegmentedChoiceOption<AnimalMode>[] = [
  {
    value: 'learn',
    label: 'Learn',
  },
  {
    value: 'solo',
    label: '1 Player',
  },
  {
    value: 'together',
    label: '2 Players',
  },
]

const ANIMAL_DIFFICULTIES: CrownDifficultyOption<AnimalDifficulty>[] = [
  { value: 'easy', label: 'Easy', crowns: 1 },
  { value: 'hard', label: 'Hard', crowns: 2 },
]

function SoloOptionsReveal({
  expanded,
  children,
}: {
  expanded: boolean
  children: ReactNode
}) {
  return (
    <div
      className="animal-difficulty-reveal"
      data-expanded={expanded}
      aria-hidden={!expanded}
      inert={!expanded}
    >
      <div>
        <div
          style={{
            display: 'grid',
            gap: uiTokens.panelStackGap,
            paddingTop: uiTokens.panelStackGap,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

const FactCard = ({
  fact,
  onClick,
  isPressed,
  expanded,
  onToggleZoom,
}: {
  fact: VisualFact
  onClick?: () => void
  isPressed?: boolean
  expanded: boolean
  onToggleZoom: () => void
}) => {
  const gestures = usePictureGestures({
    onActivate: onClick,
    onToggleZoom,
    expanded,
  })
  return (
    <button
      type="button"
      {...gestures}
      className="animal-fact-card"
      data-country-clue={fact.countryClue || undefined}
      data-size-comparison={fact.comparisons ? true : undefined}
      aria-pressed={onClick ? isPressed : undefined}
      aria-label={`${fact.label}: ${fact.text}`}
    >
      {fact.illustration ? (
        <img
          data-animal-fact-image
          src={fact.illustration}
          decoding="async"
          alt=""
          style={{
            objectFit: fact.illustrationFit ?? 'cover',
            ...(fact.detailPosition && {
              objectPosition: fact.detailPosition,
              transform: `scale(${fact.detailScale ?? 2.1})`,
              transformOrigin: fact.detailPosition,
            }),
          }}
        />
      ) : (
        <span className="animal-fact-symbol" aria-hidden="true">
          {fact.visual}
        </span>
      )}
      {fact.word && (
        <strong data-animal-fact-word data-wrap={fact.wrapCaption}>
          {getAnimalCardLabel(fact.word)}
        </strong>
      )}
    </button>
  )
}

const FactGrid = ({
  facts,
  onAbilityClick,
  isGenericAbilityShown = false,
  creatureKey,
  onCycleComparison,
}: {
  facts: VisualFact[]
  onCycleComparison: (count: number) => void
  onAbilityClick?: () => void
  isGenericAbilityShown?: boolean
  creatureKey?: string
}) => {
  const [expandedLabel, setExpandedLabel] = useState<string | null>(null)
  return (
    <div data-animal-fact-grid className="animal-fact-grid">
      {facts.map((fact) => (
        <div
          key={fact.label}
          style={{
            visibility:
              expandedLabel !== null && expandedLabel !== fact.label
                ? 'hidden'
                : undefined,
          }}
        >
          <FactCard
            // Cancel pending clicks on navigation without resetting the grid's zoom.
            key={creatureKey}
            fact={fact}
            expanded={expandedLabel === fact.label}
            onToggleZoom={() =>
              setExpandedLabel((previous) =>
                previous === fact.label ? null : fact.label
              )
            }
            onClick={
              fact.comparisons
                ? () => onCycleComparison(fact.comparisons!.length)
                : fact.isAbility
                  ? onAbilityClick
                  : undefined
            }
            isPressed={fact.isAbility ? isGenericAbilityShown : undefined}
          />
        </div>
      ))}
    </div>
  )
}

const AnimalPortrait = ({
  animal,
  photo,
  showLocation = false,
}: {
  animal: CatalogAnimal
  showLocation?: boolean
  photo?: { src: string; alt: string; onError: () => void }
}) => {
  const map = showLocation && animal.kind === 'country' ? animal : undefined
  return (
    <div
      className="animal-portrait"
      data-continent-map={map ? true : undefined}
    >
      <img
        src={map?.locationImage ?? photo?.src ?? animal.image}
        style={
          map ? { backgroundImage: `url("${map.continentImage}")` } : undefined
        }
        decoding="async"
        alt={
          map
            ? `${map.name} highlighted on the map of ${map.mapContinent}`
            : (photo?.alt ?? creatureDisplayName(animal))
        }
        onError={photo?.onError}
      />
      <strong>
        {creatureDisplayName(animal)}
        {map && <small> · {map.mapContinent}</small>}
      </strong>
    </div>
  )
}

type AnimalPlayContentProps = ReturnType<
  typeof useAnimalSession
>['playProps'] & {
  animal: CatalogAnimal
  theme: ActivityChoreProps['theme']
}

const AnimalPlayContent = (props: AnimalPlayContentProps) => {
  const {
    getTeachingFacts,
    mode,
    isGenericLearnAbilityShown,
    animal,
    animalIndex,
    isLastAnimal,
    theme,
    onPrevious,
    onNext,
    availableLetters,
    onSelectLetter,
    onToggleLearnAbility,
  } = props
  const [comparisonIndex, setComparisonIndex] = useState(0)
  const cycleComparison = (count: number) =>
    setComparisonIndex((index) => (index + 1) % count)
  const teachingFacts = getTeachingFacts(
    animal,
    theme.id,
    mode !== 'learn' || isGenericLearnAbilityShown
  ).map((fact) =>
    fact.comparisons ? { ...fact, ...fact.comparisons[comparisonIndex] } : fact
  )
  // Keep the appearance detail until last, so it does not reveal the answer first.
  const playFacts =
    animal.kind === 'teenieping'
      ? ['THEME', 'PROP', 'MAGIC', 'LOOKS'].flatMap((label) =>
          teachingFacts.filter((fact) => fact.label === label)
        )
      : animal.kind === 'prehistoric'
        ? [
            ...teachingFacts.filter((fact) => !fact.isAbility),
            ...teachingFacts.filter((fact) => fact.isAbility),
          ]
        : teachingFacts
  if (mode === 'learn') {
    return (
      <>
        <TrainingPhotoPortrait key={`portrait-${animal.kind}`} animal={animal}>
          {(photo) => (
            <AnimalPortrait animal={animal} photo={photo} showLocation />
          )}
        </TrainingPhotoPortrait>
        <FactGrid
          key={`${animal.kind}-${mode}`}
          creatureKey={animal.name}
          facts={teachingFacts}
          onCycleComparison={cycleComparison}
          onAbilityClick={onToggleLearnAbility}
          isGenericAbilityShown={isGenericLearnAbilityShown}
        />
        <LearningNavigation
          key={`navigation-${animal.kind}`}
          creatureName={creatureLabel(animal)}
          currentLetter={animal.name.charAt(0).toUpperCase()}
          availableLetters={availableLetters}
          onSelectLetter={onSelectLetter}
          theme={theme}
          canGoPrevious={animalIndex > 0}
          isLastAnimal={isLastAnimal}
          onPrevious={onPrevious}
          onNext={onNext}
        />
      </>
    )
  }

  return (
    <AnimalGuessingRound
      key={`${animal.kind}-${animal.name}-${animalIndex}-${mode}`}
      {...props}
      facts={
        mode === 'solo' && animal.kind === 'country'
          ? playFacts.filter(
              (fact) => fact.label === props.countryClue.toUpperCase()
            )
          : playFacts
      }
      onCycleComparison={cycleComparison}
    />
  )
}

function getChoiceContent(
  choice: CatalogAnimal,
  difficulty: AnimalDifficulty,
  countryAnswer: CountryAnswer
) {
  if (choice.kind === 'country') {
    if (countryAnswer === 'flag')
      return { label: choice.flagDescription, text: '', image: choice.image }
    const text = countryAnswer === 'capital' ? choice.capital : choice.name
    return { label: text, text, image: undefined }
  }
  const text = creatureDisplayName(choice)
  return {
    label: text,
    text,
    image:
      choice.kind === 'prehistoric' && difficulty === 'hard'
        ? choice.realisticImage
        : choice.image,
  }
}

function SoloAnswerChoices({
  animal,
  theme,
  answerChoices,
  dismissedChoices,
  leavingChoice,
  answeredCorrectly,
  difficulty,
  countryAnswer,
  onSoloChoice,
}: AnimalPlayContentProps) {
  return (
    <div
      aria-label={`${formatAnimalName(creatureLabel(animal))} choices`}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: 8,
        width: '100%',
      }}
    >
      {answerChoices
        .filter((choice) => !dismissedChoices.includes(choice.name))
        .map((choice) => {
          const content = getChoiceContent(choice, difficulty, countryAnswer)
          const isWrong = leavingChoice === choice.name
          const isCorrect = answeredCorrectly && choice.name === animal.name
          const borderColor = isCorrect
            ? theme.colors.primary
            : isWrong
              ? theme.colors.secondary
              : theme.colors.accent
          const animation = isWrong
            ? 'animal-choice-fly-away 0.65s ease-in forwards'
            : isCorrect
              ? 'animal-choice-pop 0.32s ease both'
              : undefined

          return (
            <button
              key={choice.name}
              type="button"
              onClick={() => onSoloChoice(choice)}
              disabled={Boolean(leavingChoice) || answeredCorrectly}
              aria-label={content.label}
              style={{
                minHeight: choice.kind === 'country' ? 64 : 126,
                padding: 5,
                borderRadius: 20,
                border: `4px solid ${borderColor}`,
                background: theme.colors.surface,
                color: theme.colors.text,
                fontFamily: theme.fonts.heading,
                fontSize: choice.kind === 'country' ? '1rem' : '0.76rem',
                fontWeight: 800,
                overflowWrap: 'anywhere',
                animation,
              }}
            >
              {content.image && (
                <img
                  {...responsiveImage(content.image, '120px')}
                  src={content.image}
                  decoding="async"
                  alt=""
                  style={{ width: '100%', height: 84, objectFit: 'contain' }}
                />
              )}
              {content.text}
              {isCorrect ? ' \u2713' : isWrong ? ' \u2715' : ''}
            </button>
          )
        })}
    </div>
  )
}

function AnimalGuessingRound(
  props: AnimalPlayContentProps & {
    facts: VisualFact[]
    onCycleComparison: (count: number) => void
  }
) {
  const {
    facts,
    mode,
    animal,
    theme,
    isLastAnimal,
    onNext,
    answeredCorrectly,
  } = props
  const firstStep = mode === 'together' ? -1 : 0
  const [step, setStep] = useState(firstStep)
  const atEnd = mode === 'together' && step === facts.length
  const showAnswer = mode === 'together' && (step === -1 || atEnd)
  const lastClue = step === facts.length - 1
  const fact = facts[step]
  const nextLabel = atEnd
    ? isLastAnimal
      ? 'Finish game'
      : 'Next round'
    : mode === 'together' && lastClue
      ? 'Show answer'
      : 'Next clue'

  return (
    <section className="animal-guessing-round" aria-label="Guessing round">
      {showAnswer ? (
        <div className="animal-guessing-answer">
          <PicturePortrait
            label={`Enlarge ${creatureDisplayName(animal)} picture`}
            creatureKey={animal.name}
          >
            <AnimalPortrait animal={animal} />
          </PicturePortrait>
        </div>
      ) : (
        fact && (
          <FactGrid
            key={step}
            facts={[fact]}
            onCycleComparison={props.onCycleComparison}
          />
        )
      )}
      {mode === 'solo' && <SoloAnswerChoices {...props} />}
      {(mode === 'together' || facts.length > 1) && (
        <div className="activity-inline-action-row animal-guessing-navigation">
          {(['previous', 'next'] as const).map((direction) => (
            <AnimalNavigationButton
              key={direction}
              direction={direction}
              label={
                direction === 'previous'
                  ? atEnd
                    ? 'Last clue'
                    : 'Previous clue'
                  : nextLabel
              }
              theme={theme}
              onClick={
                direction === 'previous'
                  ? () => setStep((value) => Math.max(firstStep, value - 1))
                  : atEnd
                    ? onNext
                    : () =>
                        setStep((value) => Math.min(facts.length, value + 1))
              }
              disabled={
                answeredCorrectly ||
                (direction === 'previous'
                  ? step === firstStep
                  : mode === 'solo' && lastClue)
              }
            />
          ))}
        </div>
      )}
    </section>
  )
}

const AnimalTester = (props: ActivityChoreProps) => {
  const {
    theme,
    totalProblems,
    starReward,
    isRunning,
    isEditable = true,
    onAdjustProblems,
    onStarsChange,
    completionImage,
    failureImage,
    failureModeEnabled = true,
  } = props
  const {
    collection,
    collectionError,
    isCollectionLoading,
    collectionLocked,
    changeCollection,
    mode,
    setMode,
    difficulty,
    setDifficulty,
    setCountryClue,
    setCountryAnswer,
    results,
    isSetup,
    isSuccessState,
    isFinished,
    animal,
    playProps,
    persistence,
  } = useAnimalSession(props)
  const presentation = CREATURE_COLLECTIONS[collection]
  const collectionLabel = presentation.singular
  const countryIcons = COUNTRY_OPTION_IMAGES[theme.id]
  const modeImages =
    collection === 'countries'
      ? countryIcons.modes
      : CREATURE_MODE_IMAGES[collection]
  usePrimaryActionImage(presentation.actionImage)
  const themeStyle: CSSProperties & Record<`--animal-${string}`, string> = {
    '--animal-primary': theme.colors.primary,
    '--animal-accent': theme.colors.accent,
    '--animal-secondary': theme.colors.secondary,
    '--animal-surface': theme.colors.surface,
    '--animal-text': theme.colors.text,
    '--animal-heading': theme.fonts.heading,
    '--animal-body': theme.fonts.body,
    '--animal-fact-shadow': `${theme.colors.accent}66`,
    '--animal-caption': `${theme.colors.surface}80`,
    '--animal-portrait-surface': `${theme.colors.surface}dd`,
  }
  const gameModeControls = (
    <div style={{ width: uiTokens.controlRowWidth, maxWidth: '100%' }}>
      <SegmentedChoiceControl
        theme={theme}
        value={mode}
        options={MODE_OPTIONS.map((option) => ({
          ...option,
          icon: modeImages[option.value],
        }))}
        onChange={setMode}
        ariaLabel={`${collectionLabel} game mode`}
      />
      <SoloOptionsReveal
        expanded={mode === 'solo' && collection !== 'countries'}
      >
        <CrownDifficultyControl
          theme={theme}
          value={difficulty}
          options={ANIMAL_DIFFICULTIES}
          onChange={setDifficulty}
          ariaLabel={`${collectionLabel} difficulty`}
        />
      </SoloOptionsReveal>
      <SoloOptionsReveal
        expanded={mode === 'solo' && collection === 'countries'}
      >
        <SegmentedChoiceControl
          theme={theme}
          ariaLabel="Country clue"
          value={playProps.countryClue}
          onChange={setCountryClue}
          options={[
            {
              value: 'outline',
              label: 'Show the outline',
              icon: countryIcons.outline,
            },
            {
              value: 'capital',
              label: 'Show the capital',
              icon: countryIcons.capital,
            },
          ]}
        />
        <SegmentedChoiceControl
          theme={theme}
          ariaLabel="Country answer"
          className="country-answer-options"
          value={playProps.countryAnswer}
          onChange={setCountryAnswer}
          options={[
            { value: 'name', label: 'Guess by name', icon: countryIcons.name },
            { value: 'flag', label: 'Guess by flag', icon: countryIcons.flag },
            {
              value: 'capital',
              label: 'Guess by capital',
              icon: countryIcons.capital,
              disabled: playProps.countryClue !== 'outline',
            },
          ]}
        />
      </SoloOptionsReveal>
    </div>
  )

  return (
    <ActivityOutcomeShell
      persistence={persistence}
      isFinished={isFinished}
      isSuccessState={isSuccessState}
      completionImage={completionImage}
      failureImage={failureImage}
      successAlt={`Amazing ${collectionLabel.toLowerCase()} explorer!`}
      failureAlt={`Let's learn some more ${collection}!`}
      className="animal-tester flex w-full flex-col items-center"
      style={themeStyle}
    >
      {!collectionLocked && (
        <SegmentedChoiceControl
          theme={theme}
          value={collection}
          ariaLabel="Creature collection"
          onChange={changeCollection}
          style={{
            width: uiTokens.controlRowWidth,
            maxWidth: '100%',
          }}
          options={Object.values(CREATURE_COLLECTIONS).map(
            ({ value, label, icon }) => ({
              value,
              label,
              icon,
              loading: collection === value && isCollectionLoading,
              disabled:
                value === 'teeniepings' && !TEENIEPING_COLLECTION_AVAILABLE,
            })
          )}
        />
      )}
      {collectionLocked && isCollectionLoading && (
        <ResourceLoadingIcon
          src={presentation.icon}
          loading
          label={`Loading ${collectionLabel} pictures`}
        />
      )}
      {collectionError && (
        <div role="alert">
          <p>{collectionError}</p>
          <ActionButton
            theme={theme}
            label="Try again"
            icon={null}
            color={theme.colors.primary}
            onClick={() => changeCollection(collection)}
          />
        </div>
      )}
      {isSetup && !isEditable && gameModeControls}
      <ActivitySetupControls
        isSetup={isSetup}
        theme={theme}
        totalProblems={totalProblems}
        onAdjustProblems={onAdjustProblems}
        starReward={starReward}
        onStarsChange={onStarsChange}
        previousAriaLabel={`Fewer ${collection}`}
        nextAriaLabel={`More ${collection}`}
        isEditable={isEditable}
        starMax={10}
        beforeProblemControl={gameModeControls}
      />

      {isRunning && animal && (
        <ActivityPlayArea
          theme={theme}
          results={getVisibleActivityResults(results, failureModeEnabled)}
          correctIcon={getThemeAsset(theme.id, 'quizCorrectImage')}
          incorrectIcon={getThemeAsset(theme.id, 'quizIncorrectImage')}
          hideAlt
          showResultBar={mode === 'solo'}
        >
          <AnimalPlayContent {...playProps} animal={animal} theme={theme} />
        </ActivityPlayArea>
      )}
      <style>{getChoiceFeedbackAnimationStyles('animal-choice')}</style>
    </ActivityOutcomeShell>
  )
}

export default AnimalTester
