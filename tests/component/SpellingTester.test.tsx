import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import SpellingTester from '../../src/components/SpellingTester'
import { themes } from '../../src/contexts/ThemeContext'
import { PICTURE_WORD_SETS } from '../../src/data/pictureWordSets'

vi.mock('../../src/lib/celebrate', () => ({ celebrateSuccess: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it.each([
  ['Countries', 'countries', 'United Kingdom'],
  ['Insects', 'insects', 'praying mantis'],
] as const)(
  'spells a name from %s with spaces supplied',
  async (label, set, name) => {
    vi.useFakeTimers()
    const props = {
      theme: themes.princess,
      totalProblems: 1,
      starReward: 1,
      isRunning: false,
      onAdjustProblems: vi.fn(),
      onStarsChange: vi.fn(),
      onComplete: vi.fn(),
    }
    const view = render(<SpellingTester {...props} />)
    fireEvent.click(screen.getByRole('radio', { name: label }))
    const words = PICTURE_WORD_SETS[set]
    const index = words.findIndex((word) => word.name === name)
    vi.spyOn(Math, 'random').mockReturnValueOnce((index + 0.5) / words.length)
    view.rerender(<SpellingTester {...props} isRunning />)
    await act(() => vi.advanceTimersToNextFrame())
    expect(screen.getByAltText(name)).toHaveAttribute(
      'src',
      words[index]!.image
    )
    for (const letter of name.toLowerCase().replaceAll(' ', '')) {
      fireEvent.click(screen.getByRole('button', { name: letter, exact: true }))
      await act(() => vi.advanceTimersByTimeAsync(450))
    }
    await act(() => vi.advanceTimersByTimeAsync(1100))
    expect(props.onComplete).toHaveBeenCalledOnce()
  }
)
