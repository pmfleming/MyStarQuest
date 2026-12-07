import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AlphabetTester from '../../src/components/AlphabetTester'
import { PICTURE_WORD_SETS } from '../../src/data/pictureWordSets'
import { themes } from '../../src/contexts/ThemeContext'
import heartping from '../../src/assets/teenie/heart.webp'
import crown from '../../src/assets/themes/princess/story-progress-crown.svg'

vi.mock('../../src/lib/celebrate', () => ({ celebrateSuccess: vi.fn() }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const props = () => ({
  theme: themes.princess,
  totalProblems: 2,
  starReward: 3,
  isRunning: true,
  onAdjustProblems: vi.fn(),
  onStarsChange: vi.fn(),
  onComplete: vi.fn(),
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
      .find((item) => item.image === image)!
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

it('ignores clicks during feedback and fails after three mistakes', async () => {
  const p = props()
  render(<AlphabetTester {...p} />)
  answer(false)
  answer(false)
  await advance(600)
  answer(false)
  await advance(600)
  expect(p.onFail).not.toHaveBeenCalled()
  answer(false)
  await advance(2999)
  expect(p.onFail).not.toHaveBeenCalled()
  await advance(1)
  expect(p.onFail).toHaveBeenCalledTimes(1)
  expect(p.onComplete).not.toHaveBeenCalled()
})
