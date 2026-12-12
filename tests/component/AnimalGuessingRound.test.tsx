import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import AnimalTester from '../../src/components/AnimalTester'
import { themes } from '../../src/contexts/ThemeContext'
import animals from '../../src/data/creatureCollections/animals'
import { CHOICE_FEEDBACK_TIMING } from '../../src/components/ui/choiceFeedback'
import { activityProps } from '../helpers/activityProps'

vi.mock('../../src/lib/shuffle', () => ({
  shuffle: <T,>(items: T[]) => [...items],
}))
vi.mock('../../src/lib/celebrate', () => ({ celebrateSuccess: vi.fn() }))
afterEach(() => vi.useRealTimers())

function start(mode: '1 Player' | '2 Players', theme: keyof typeof themes) {
  const props = activityProps({
    theme: themes[theme],
    totalProblems: 2,
    onExit: vi.fn(),
    failureModeEnabled: false,
  })
  const view = render(<AnimalTester {...props} />)
  fireEvent.click(screen.getByRole('radio', { name: mode }))
  view.rerender(<AnimalTester {...props} isRunning />)
  return { props, ...view }
}
const nextClue = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Next clue' }))
const clueButtons = () =>
  screen.queryAllByRole('button', {
    name: /^(LOCATION|ENVIRONMENT|FOOD|ABILITY):/,
  })

it.each(['teenie', 'princess'] as const)(
  'requires manual clues and a correct solo answer in %s',
  (theme) => {
    vi.useFakeTimers()
    const { props } = start('1 Player', theme)
    const first = screen
      .getByRole('button', { name: /^LOCATION:/ })
      .getAttribute('aria-label')
    expect(clueButtons()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Previous clue' })).toBeDisabled()
    act(() => vi.advanceTimersByTime(15000))
    expect(screen.getByLabelText(first!)).toBeInTheDocument()
    expect(clueButtons()).toHaveLength(1)
    nextClue()
    expect(
      screen.getByRole('button', { name: /^ENVIRONMENT:/ })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Previous clue' }))
    expect(screen.getByLabelText(first!)).toBeInTheDocument()
    nextClue()
    nextClue()
    nextClue()
    expect(clueButtons()).toHaveLength(1)
    expect(
      screen.getByRole('button', { name: /^ABILITY:/ })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next clue' })).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: 'Show answer' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Round \d|Clue \d|Pick the right|Who am I/)
    ).not.toBeInTheDocument()
    const choiceGroup = screen.getByLabelText('Animal choices')
    expect(choiceGroup.querySelector('source')).toBeNull()
    const choices = within(choiceGroup)
    const wrong = choices
      .getAllByRole('button')
      .find((button) => button.getAttribute('aria-label') !== 'Alpaca')!
    fireEvent.click(wrong)
    act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.wrongMs))
    expect(wrong).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /^ABILITY:/ })
    ).toBeInTheDocument()
    expect(props.onComplete).not.toHaveBeenCalled()
    fireEvent.click(choices.getByRole('button', { name: 'Alpaca' }))
    expect(choiceGroup.querySelector('source')?.srcset).toContain(
      'alpaca-motion.webp'
    )
    act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.correctMs))
    expect(
      screen.getByRole('button', { name: /^LOCATION:/ })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous clue' })).toBeDisabled()
    expect(props.onComplete).not.toHaveBeenCalled()
  }
)

it.each(['teenie', 'princess'] as const)(
  'shows the two-player answer at both ends, with safe clues in %s',
  (theme) => {
    const { props } = start('2 Players', theme)
    expect(screen.getByAltText('Alpaca')).toBeInTheDocument()
    expect(
      screen.getByAltText('Alpaca').closest('picture')?.querySelector('source')
        ?.srcset
    ).toContain('alpaca-motion.webp')
    expect(clueButtons()).toHaveLength(0)
    expect(screen.queryByLabelText('Animal choices')).not.toBeInTheDocument()
    nextClue()
    expect(screen.queryByAltText('Alpaca')).not.toBeInTheDocument()
    expect(clueButtons()).toHaveLength(1)
    nextClue()
    nextClue()
    nextClue()
    const expectedAbility = animals
      .getTeachingFacts(animals.catalog[0]!, theme, true)
      .find((fact) => fact.isAbility)!
    expect(
      screen.getByRole('button', { name: /^ABILITY:/ }).querySelector('img')
    ).toHaveAttribute('src', expectedAbility.illustration)
    expect(
      screen.getByRole('button', { name: /^ABILITY:/ }).querySelector('source')
        ?.srcset
    ).toContain(`/${theme}/motion/wool-motion.webp`)
    expect(
      screen.queryByRole('button', { name: 'Next round' })
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }))
    expect(screen.getByAltText('Alpaca')).toBeInTheDocument()
    expect(clueButtons()).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Last clue' }))
    expect(screen.queryByAltText('Alpaca')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /^ABILITY:/ })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }))
    expect(screen.getByAltText('Anteater')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous clue' })).toBeDisabled()
    nextClue()
    nextClue()
    nextClue()
    nextClue()
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Finish game' }))
    expect(props.onExit).toHaveBeenCalledOnce()
    expect(props.onComplete).not.toHaveBeenCalled()
  }
)

it('marks solo answers without glyphs and fails after the third mistake with answers locked', () => {
  vi.useFakeTimers()
  const props = activityProps({
    theme: themes.teenie,
    totalProblems: 2,
    onExit: vi.fn(),
    onFail: vi.fn(),
  })
  const view = render(<AnimalTester {...props} />)
  fireEvent.click(screen.getByRole('radio', { name: '1 Player' }))
  view.rerender(<AnimalTester {...props} isRunning />)
  const choiceButtons = () =>
    within(screen.getByLabelText('Animal choices')).getAllByRole('button')
  const expectNoGlyphs = () => {
    for (const button of choiceButtons())
      expect(button.textContent).not.toMatch(/[✓✕]/)
  }
  const chooseWrong = (answer: string) => {
    const wrong = choiceButtons().find(
      (button) => button.getAttribute('aria-label') !== answer
    )!
    fireEvent.click(wrong)
    return wrong
  }

  const firstWrong = chooseWrong('Alpaca')
  expect(firstWrong).toHaveAttribute('data-choice-feedback', 'wrong')
  expectNoGlyphs()
  act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.wrongMs))
  expect(firstWrong).not.toBeInTheDocument()
  chooseWrong('Alpaca')
  act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.wrongMs))
  const correct = screen.getByRole('button', { name: 'Alpaca' })
  fireEvent.click(correct)
  expect(correct).toHaveAttribute('data-choice-feedback', 'correct')
  expectNoGlyphs()
  act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.correctMs))
  expect(props.onFail).not.toHaveBeenCalled()

  const lastWrong = chooseWrong('Anteater')
  expect(lastWrong).toHaveAttribute('data-choice-feedback', 'wrong')
  act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.failureMs - 1))
  expect(props.onFail).not.toHaveBeenCalled()
  expect(choiceButtons()).toHaveLength(3)
  for (const button of choiceButtons()) expect(button).toBeDisabled()
  act(() => vi.advanceTimersByTime(1))
  expect(props.onFail).toHaveBeenCalledOnce()
  expect(props.onComplete).not.toHaveBeenCalled()
})

it('resets the clue step when a round is stopped and restarted', () => {
  const { props, rerender } = start('1 Player', 'teenie')
  nextClue()
  rerender(<AnimalTester {...props} />)
  rerender(<AnimalTester {...props} isRunning />)
  expect(screen.getByRole('button', { name: /^LOCATION:/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Previous clue' })).toBeDisabled()
})
