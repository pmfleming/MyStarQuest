import { Fragment, useCallback, useState, type CSSProperties } from 'react'
import { useCheckedActivityChallenge } from '../hooks/useActivityChallenge'
import {
  generateLargeNumbersProblem,
  type LargeNumbersDifficulty,
  type LargeNumbersProblem,
  type OperationMode,
} from '../lib/largeNumbersProblems'
import {
  getPlaceValueTotal,
  EMPTY_PLACE_VALUES,
} from '../lib/positionalNotationProblems'
import { useProblemHistory } from '../lib/useProblemHistory'
import { uiTokens } from '../tokens'
import { getThemeAsset } from '../ui/themeAssets'
import { getActivityFeedbackAnimationStyles } from './ui/activityAnimationStyles'
import { type ActivityChoreProps } from './ui/ActivityControls'
import { CounterGroup, MathCounter, TenRod } from './ui/ActivityMathCounters'
import MathActivityPlayArea from './ui/MathActivityPlayArea'
import LargeNumbersExpandedAnswer from './ui/LargeNumbersExpandedAnswer'
import MathActivityShell from './ui/MathActivityShell'
import { NumberStepper } from './ui/StepperButton'
import CrownDifficultyControl, {
  type CrownDifficultyOption,
} from './ui/CrownDifficultyControl'
import SegmentedChoiceControl, {
  type SegmentedChoiceOption,
} from './ui/SegmentedChoiceControl'

const MAX_SUM = 99
const MAX_LOOSE_ONES = 19
const PLACE_GRID_COLUMNS = '44px 40px minmax(82px, 1fr) 42px minmax(82px, 1fr)'
const placeGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: PLACE_GRID_COLUMNS,
  gap: 4,
  alignItems: 'stretch',
}
const TENS_COUNTER_COLUMNS = '2 / 4'
const DIGIT_STEPPER_WIDTH = 30
const DIGIT_STEPPER_HEIGHT = 40
const DIGIT_FONT_SIZE = 54
const ANSWER_DIGIT_FONT_SIZE = 50
const TEN_COUNTER_SIZE = 10
const ONE_COUNTER_SIZE = 24

const { mathCounterGap: DOT_GAP } = uiTokens.activityTokens

const OPERATION_OPTIONS: SegmentedChoiceOption<OperationMode>[] = [
  { value: 'addition', label: 'Addition only', symbol: '+' },
  { value: 'subtraction', label: 'Subtraction only', symbol: '−' },
  { value: 'both', label: 'Addition and subtraction', symbol: '+ / −' },
]

const DIFFICULTY_OPTIONS: CrownDifficultyOption<LargeNumbersDifficulty>[] = [
  { value: 'easy', label: 'Easy', crowns: 1 },
  { value: 'hard', label: 'Hard', crowns: 2 },
  { value: 'three-crowns', label: 'Three crowns: 1–9,999', crowns: 3 },
  { value: 'four-crowns', label: 'Four crowns: 1–999,999', crowns: 4 },
]

const EMPTY_PROBLEM: LargeNumbersProblem = { a: 0, b: 0, operation: '+' }

function getProblemKey(problem: LargeNumbersProblem): string {
  return `${problem.a}${problem.operation}${problem.b}`
}

const getDigits = (value: number) => ({
  hundreds: Math.floor(value / 100),
  tens: Math.floor((value % 100) / 10),
  ones: value % 10,
})

function SmallNumberEquation({
  theme,
  problem,
  answer,
  carriedTen,
}: {
  theme: ActivityChoreProps['theme']
  problem: LargeNumbersProblem
  answer: number
  carriedTen: number
}) {
  const { a: operandA, b: operandB, operation } = problem
  const answerDigits = getDigits(answer)
  const digitCellStyle = (
    background: string,
    isAnswer = false
  ): CSSProperties => ({
    minHeight: isAnswer ? 58 : 62,
    borderRadius: 8,
    background,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: theme.fonts.heading,
    fontSize: isAnswer ? ANSWER_DIGIT_FONT_SIZE : DIGIT_FONT_SIZE,
    fontWeight: 900,
    lineHeight: 1,
    color: theme.colors.text,
    boxSizing: 'border-box',
  })

  return (
    <div
      role="group"
      aria-label={`${operandA} ${operation === '+' ? 'plus' : 'minus'} ${operandB}`}
      style={{
        width: '100%',
        borderRadius: 18,
        border: `3px dashed ${theme.colors.primary}55`,
        background: theme.colors.surface,
        padding: 12,
        boxSizing: 'border-box',
        boxShadow: `0 8px 18px ${theme.colors.primary}12`,
      }}
    >
      <div style={placeGridStyle}>
        {[
          { digits: getDigits(operandA), symbol: '' },
          {
            digits: getDigits(operandB),
            symbol: operation === '+' ? '+' : '−',
          },
        ].map(({ digits, symbol }, index) => (
          <Fragment key={index}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: theme.fonts.heading,
                fontSize: 52,
                fontWeight: 900,
                lineHeight: 1,
                color: theme.colors.primary,
              }}
            >
              {symbol}
            </div>

            <div />
            <div style={digitCellStyle(`${theme.colors.secondary}24`)}>
              {digits.tens}
            </div>
            <div />
            <div style={digitCellStyle(`${theme.colors.primary}24`)}>
              {digits.ones}
            </div>
          </Fragment>
        ))}
        <div />
        <div />
        <div style={digitCellStyle(`${theme.colors.secondary}14`)}>
          {carriedTen > 0 ? carriedTen : ''}
        </div>
        <div />
        <div />
      </div>

      <div
        style={{
          height: 5,
          borderRadius: 999,
          background: theme.colors.text,
          opacity: 0.9,
          margin: '8px 0',
        }}
      />

      <div style={placeGridStyle}>
        <div />
        <div style={digitCellStyle(`${theme.colors.accent}18`, true)}>
          {answerDigits.hundreds === 0 ? '' : answerDigits.hundreds}
        </div>
        <div style={digitCellStyle(`${theme.colors.accent}22`, true)}>
          {answerDigits.tens}
        </div>
        <div />
        <div style={digitCellStyle(`${theme.colors.accent}22`, true)}>
          {answerDigits.ones}
        </div>
      </div>
    </div>
  )
}

const stepperStyle: CSSProperties = {
  width: DIGIT_STEPPER_WIDTH,
  minWidth: DIGIT_STEPPER_WIDTH,
  height: DIGIT_STEPPER_HEIGHT,
  fontSize: '1rem',
  borderRadius: 14,
}

function NumberRod({
  theme,
  index,
}: {
  theme: ActivityChoreProps['theme']
  index: number
}) {
  return (
    <TenRod
      src={getThemeAsset(theme.id, 'mathsCounter')}
      counterSize={TEN_COUNTER_SIZE}
      delay={index * 0.04}
      animationName="large-numbers-pop-in"
      borderColor={theme.colors.secondary}
    />
  )
}

function NumberCounterControl({
  label,
  theme,
  value,
  canAdd,
  canRemove,
  isCorrect,
  adjust,
}: {
  label: 'Tens' | 'Ones'
  theme: ActivityChoreProps['theme']
  value: number
  canAdd: boolean
  canRemove: boolean
  isCorrect: boolean
  adjust: (delta: number) => void
}) {
  const tens = label === 'Tens'
  const color = tens ? theme.colors.secondary : theme.colors.primary
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        width: '100%',
        minWidth: 0,
        borderRadius: 14,
        border: `2px solid ${color}24`,
        background: `${color}10`,
        padding: 8,
        boxSizing: 'border-box',
      }}
    >
      <span
        style={{
          fontFamily: theme.fonts.heading,
          fontSize: 15,
          fontWeight: 800,
          color,
          lineHeight: 1,
        }}
      >
        {label}
      </span>
      <NumberStepper
        theme={theme}
        value={value}
        disabled={isCorrect}
        decrease={{
          onClick: () => adjust(-1),
          disabled: !canRemove,
          ariaLabel: `Remove one ${label.toLowerCase()}`,
        }}
        increase={{
          onClick: () => adjust(1),
          disabled: !canAdd,
          ariaLabel: `Add one ${label.toLowerCase()}`,
        }}
        style={{ justifyContent: 'center', gap: 4 }}
        buttonStyle={stepperStyle}
        valueStyle={{
          width: 24,
          fontSize: 26,
          fontWeight: 900,
          color,
          lineHeight: 1,
        }}
      />
      <CounterGroup
        count={value}
        color={color}
        fontFamily={theme.fonts.body}
        style={{
          justifyContent: 'center',
          gap: DOT_GAP,
          width: '100%',
          ...(tens
            ? {
                display: 'grid',
                gridTemplateColumns: 'repeat(5, max-content)',
                alignItems: 'flex-end',
                minHeight: 92,
              }
            : {
                display: 'flex',
                flexWrap: 'wrap',
                alignContent: 'center',
                alignItems: 'center',
                minHeight: 58,
              }),
        }}
      >
        {(index) =>
          tens ? (
            <NumberRod key={index} theme={theme} index={index} />
          ) : (
            <MathCounter
              key={index}
              src={getThemeAsset(theme.id, 'mathsCounter')}
              size={ONE_COUNTER_SIZE}
              delay={index * 0.04}
              animationName="large-numbers-pop-in"
            />
          )
        }
      </CounterGroup>
    </div>
  )
}

const EMPTY_ROUND = {
  problem: EMPTY_PROBLEM,
  values: EMPTY_PLACE_VALUES,
  counters: { tens: 0, looseOnes: 0 },
}

type Counters = typeof EMPTY_ROUND.counters

function counterLimit(kind: keyof Counters, { tens, looseOnes }: Counters) {
  return kind === 'tens'
    ? Math.floor((MAX_SUM - looseOnes) / 10)
    : Math.min(MAX_LOOSE_ONES, MAX_SUM - tens * 10)
}

function SmallNumberAnswer({
  theme,
  problem,
  counters,
  currentAnswer,
  isCorrect,
  onChange,
}: {
  theme: ActivityChoreProps['theme']
  problem: LargeNumbersProblem
  counters: Counters
  currentAnswer: number
  isCorrect: boolean
  onChange: (kind: keyof Counters, step: number) => void
}) {
  const { tens, looseOnes } = counters
  const carriedTen = Math.floor(looseOnes / 10)
  return (
    <>
      <SmallNumberEquation
        theme={theme}
        problem={problem}
        answer={currentAnswer}
        carriedTen={carriedTen}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: PLACE_GRID_COLUMNS,
          gap: 8,
          width: '100%',
          alignItems: 'start',
        }}
      >
        <div />
        <div style={{ gridColumn: TENS_COUNTER_COLUMNS }}>
          <NumberCounterControl
            label="Tens"
            theme={theme}
            value={tens}
            adjust={(step) => onChange('tens', step)}
            canRemove={tens > 0}
            canAdd={tens < counterLimit('tens', counters)}
            isCorrect={isCorrect}
          />
        </div>
        <div
          style={{
            minHeight: 142,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
          }}
          aria-hidden="true"
        >
          {carriedTen > 0 && <NumberRod theme={theme} index={0} />}
        </div>
        <NumberCounterControl
          label="Ones"
          theme={theme}
          value={looseOnes % 10}
          adjust={(step) => onChange('looseOnes', step)}
          canRemove={looseOnes > 0}
          canAdd={looseOnes < counterLimit('looseOnes', counters)}
          isCorrect={isCorrect}
        />
      </div>
    </>
  )
}

const LargeNumbersTester = (props: ActivityChoreProps) => {
  const { theme, isRunning, totalProblems } = props
  const [operationMode, setOperationMode] = useState<OperationMode>('addition')
  const [difficulty, setDifficulty] = useState<LargeNumbersDifficulty>('hard')
  const [{ problem, values, counters }, setRound] = useState(EMPTY_ROUND)
  const expandedDifficulty =
    difficulty === 'three-crowns' || difficulty === 'four-crowns'
      ? difficulty
      : null
  const { a: operandA, b: operandB, operation } = problem
  const { drawProblem, clearHistory } = useProblemHistory([
    difficulty,
    operationMode,
  ])

  const expectedAnswer =
    operation === '+' ? operandA + operandB : operandA - operandB
  const currentAnswer = expandedDifficulty
    ? getPlaceValueTotal(values)
    : counters.tens * 10 + counters.looseOnes

  const nextProblem = useCallback(
    (nextIndex: number) => {
      const problem = drawProblem(
        () =>
          generateLargeNumbersProblem(
            operationMode,
            difficulty,
            nextIndex,
            totalProblems
          ),
        getProblemKey
      )

      setRound({ ...EMPTY_ROUND, problem })
    },
    [drawProblem, operationMode, difficulty, totalProblems]
  )

  const resetProblem = useCallback(() => {
    clearHistory()
    setRound(EMPTY_ROUND)
  }, [clearHistory])

  const challenge = useCheckedActivityChallenge({
    ...props,
    canStart: operandA === 0,
    onStart: () => nextProblem(0),
    onReset: resetProblem,
    isAnswerCorrect: currentAnswer === expectedAnswer,
    onNextProblem: nextProblem,
  })
  const { retryCount, resultHistory, isCorrect, isWrong } = challenge

  return (
    <MathActivityShell
      {...props}
      challenge={challenge}
      animationStyles={
        getActivityFeedbackAnimationStyles('large-numbers') +
        getActivityFeedbackAnimationStyles('pv')
      }
      difficultyControl={
        <>
          <CrownDifficultyControl
            theme={theme}
            value={difficulty}
            options={DIFFICULTY_OPTIONS}
            onChange={(nextDifficulty) => {
              if (nextDifficulty === difficulty) return
              resetProblem()
              setDifficulty(nextDifficulty)
            }}
            ariaLabel="Large numbers difficulty"
            crownSize={16}
          />
          <SegmentedChoiceControl
            theme={theme}
            value={operationMode}
            options={OPERATION_OPTIONS}
            onChange={setOperationMode}
            ariaLabel="Math operations"
            showSymbolLabels={false}
          />
        </>
      }
    >
      {isRunning && (
        <MathActivityPlayArea
          theme={theme}
          results={resultHistory}
          animationPrefix="large-numbers"
          isCorrect={isCorrect}
          isWrong={isWrong}
          retryCount={retryCount}
          resultBarStyle={expandedDifficulty ? { height: 24 } : undefined}
        >
          {expandedDifficulty ? (
            <LargeNumbersExpandedAnswer
              theme={theme}
              problem={problem}
              difficulty={expandedDifficulty}
              values={values}
              isCorrect={isCorrect}
              onChange={(kind, value) =>
                setRound((current) => ({
                  ...current,
                  values: { ...current.values, [kind]: value },
                }))
              }
            />
          ) : (
            <SmallNumberAnswer
              theme={theme}
              problem={problem}
              counters={counters}
              currentAnswer={currentAnswer}
              isCorrect={isCorrect}
              onChange={(kind, step) =>
                setRound((current) => {
                  const counts = current.counters
                  const next = Math.max(
                    0,
                    Math.min(counts[kind] + step, counterLimit(kind, counts))
                  )
                  return { ...current, counters: { ...counts, [kind]: next } }
                })
              }
            />
          )}
        </MathActivityPlayArea>
      )}
    </MathActivityShell>
  )
}

export default LargeNumbersTester
