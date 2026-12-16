import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AlphabetTester from '../../src/components/AlphabetTester'
import {
  getPictureWordImage,
  PICTURE_WORD_SETS,
} from '../../src/data/pictureWordSets'
import { themes } from '../../src/contexts/ThemeContext'
import heartping from '../../src/assets/teenie/heart.webp'
import crown from '../../src/assets/themes/princess/story-progress-crown.svg'
import { CHOICE_FEEDBACK_TIMING } from '../../src/components/ui/choiceFeedback'
import { activityProps } from '../helpers/activityProps'

vi.mock('../../src/lib/celebrate', () => ({ celebrateSuccess: vi.fn() }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const props = () =>
  activityProps({
    totalProblems: 2,
    starReward: 3,
    isRunning: true,
    onFail: vi.fn(),
  })

function answer(correct = true) {
  const image = screen.getByAltText('Identify the first letter')
  const letter = image.getAttribute('src')!.split('/').pop()![0].toLowerCase()
  const choices = screen
    .getAllByRole('button')
    .filter((button) => /^[a-z]$/.test(button.textContent ?? ''))
  const choice = choices.find(
    (button) => (button.textContent === letter) === correct
  )
  expect(choice).toBeDefined()
  fireEvent.click(choice!)
}

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

it.each(['teenie', 'princess'] as const)(
  'shows picture-only position choices in the %s theme',
  (id) => {
    render(<AlphabetTester {...props()} theme={themes[id]} isRunning={false} />)
    for (const label of ['First letter', 'Anywhere']) {
      const option = screen.getByRole('radio', { name: label })
      expect(option).not.toHaveTextContent(label)
      expect(option.querySelector('img')).toHaveAttribute(
        'src',
        id === 'teenie' ? heartping : crown
      )
    }
  }
)

it.each([
  ['Animals', 'animals', 0],
  ['Countries', 'countries', 0.5],
  ['Insects', 'insects', 0.999],
  ['First words', 'firstWords', 0.25],
] as const)(
  'matches a missing letter in a single %s picture',
  async (label, set, fraction) => {
    const p = { ...props(), totalProblems: 1 }
    const view = render(<AlphabetTester {...p} isRunning={false} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Anywhere' }))
    expect(screen.queryByRole('radio', { name: 'Mixed pictures' })).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: label }))
    fireEvent.click(screen.getByRole('radio', { name: 'ABC', exact: true }))
    vi.spyOn(Math, 'random').mockReturnValue(fraction)
    view.rerender(<AlphabetTester {...p} />)
    const image = screen
      .getByAltText('Identify the missing letter')
      .getAttribute('src')
    const word = PICTURE_WORD_SETS[set]
      .find((item) => getPictureWordImage(item.image, p.theme.id) === image)!
      .name.toUpperCase()
    expect(word).toMatch(/^\p{L}+$/u)
    const index = Math.floor(fraction * word.length)
    expect(
      screen.getByText(word.slice(0, index) + '_' + word.slice(index + 1))
    ).toBeVisible()
    fireEvent.click(
      screen.getByRole('button', { name: word.charAt(index), exact: true })
    )
    await advance(1500)
    expect(p.onComplete).toHaveBeenCalledOnce()
  }
)

const firstWordFraction = (name: string) => {
  const words = PICTURE_WORD_SETS.firstWords
  const index = words.findIndex((word) => word.name === name)
  expect(index).toBeGreaterThanOrEqual(0)
  return (index + 0.5) / words.length
}

it('changes the picture with the theme and keeps the same first letter', async () => {
  const p = { ...props(), totalProblems: 1 }
  const view = render(<AlphabetTester {...p} isRunning={false} />)
  fireEvent.click(screen.getByRole('radio', { name: 'First words' }))
  vi.spyOn(Math, 'random').mockReturnValueOnce(firstWordFraction('bus'))
  for (const id of ['teenie', 'princess'] as const) {
    view.rerender(<AlphabetTester {...p} theme={themes[id]} />)
    expect(screen.getByAltText('Identify the first letter')).toHaveAttribute(
      'src',
      expect.stringContaining(`/${id}/bus.webp`)
    )
  }
  fireEvent.click(screen.getByRole('button', { name: 'b', exact: true }))
  await advance(1500)
  expect(p.onComplete).toHaveBeenCalledOnce()
})

it('keeps the hyphen visible when matching a letter in X-ray', async () => {
  const p = { ...props(), totalProblems: 1 }
  const view = render(<AlphabetTester {...p} isRunning={false} />)
  fireEvent.click(screen.getByRole('radio', { name: 'First words' }))
  fireEvent.click(screen.getByRole('radio', { name: 'Anywhere' }))
  vi.spyOn(Math, 'random')
    .mockReturnValueOnce(firstWordFraction('x-ray'))
    .mockReturnValueOnce(0.3)
  view.rerender(<AlphabetTester {...p} />)
  expect(screen.getByText('x-_ay')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'r', exact: true }))
  await advance(1500)
  expect(p.onComplete).toHaveBeenCalledOnce()
})

const letterChoices = () =>
  screen
    .getAllByRole('button')
    .filter((button) => /^[a-z]$/.test(button.textContent ?? ''))

it('removes a wrong letter after it flies away and restores all letters on the next problem', async () => {
  const p = props()
  render(<AlphabetTester {...p} />)
  expect(letterChoices()).toHaveLength(3)
  answer(false)
  const wrong = letterChoices().find(
    (button) => button.dataset.choiceFeedback === 'wrong'
  )!
  expect(wrong).toBeDefined()
  expect(wrong.textContent).not.toMatch(/[✓✕]/)
  for (const button of letterChoices()) expect(button).toBeDisabled()
  await advance(CHOICE_FEEDBACK_TIMING.wrongMs - 1)
  expect(wrong).toBeInTheDocument()
  await advance(1)
  expect(wrong).not.toBeInTheDocument()
  expect(letterChoices()).toHaveLength(2)
  for (const button of letterChoices()) {
    expect(button).toBeEnabled()
    expect(button).not.toHaveAttribute('data-choice-feedback')
  }
  answer(true)
  const correct = letterChoices().find(
    (button) => button.dataset.choiceFeedback === 'correct'
  )
  expect(correct).toBeDefined()
  await advance(CHOICE_FEEDBACK_TIMING.correctMs)
  expect(letterChoices()).toHaveLength(3)
  for (const button of letterChoices())
    expect(button).not.toHaveAttribute('data-choice-feedback')
})

it('ignores clicks during feedback and fails after three mistakes', async () => {
  const p = props()
  render(<AlphabetTester {...p} />)
  answer(false)
  answer(false)
  await advance(CHOICE_FEEDBACK_TIMING.wrongMs)
  // Only the first click counted, so one wrong letter is still on offer.
  answer(false)
  await advance(CHOICE_FEEDBACK_TIMING.wrongMs)
  expect(letterChoices()).toHaveLength(1)
  answer(true)
  await advance(CHOICE_FEEDBACK_TIMING.correctMs)
  expect(p.onFail).not.toHaveBeenCalled()
  answer(false)
  await advance(CHOICE_FEEDBACK_TIMING.failureMs - 1)
  expect(p.onFail).not.toHaveBeenCalled()
  for (const button of letterChoices()) expect(button).toBeDisabled()
  await advance(1)
  expect(p.onFail).toHaveBeenCalledTimes(1)
  expect(p.onComplete).not.toHaveBeenCalled()
})
