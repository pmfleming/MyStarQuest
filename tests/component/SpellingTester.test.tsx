import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import SpellingTester from '../../src/components/SpellingTester'
import { themes } from '../../src/contexts/ThemeContext'
import { PICTURE_WORD_SETS } from '../../src/data/pictureWordSets'
import { activityProps } from '../helpers/activityProps'

vi.mock('../../src/lib/celebrate', () => ({ celebrateSuccess: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it.each([
  ['Countries', 'countries', 'United Kingdom', 'princess'],
  ['Insects', 'insects', 'praying mantis', 'princess'],
  ['First words', 'firstWords', 'x-ray', 'princess'],
  ['First words', 'firstWords', 'cake', 'teenie'],
  ['First words', 'firstWords', 'cake', 'princess'],
] as const)(
  'spells a %s (%s) word "%s" in the %s theme',
  async (label, set, name, id) => {
    vi.useFakeTimers()
    const props = activityProps({ theme: themes[id] })
    const view = render(<SpellingTester {...props} />)
    fireEvent.click(screen.getByRole('radio', { name: label }))
    const words = PICTURE_WORD_SETS[set]
    const index = words.findIndex((word) => word.name === name)
    vi.spyOn(Math, 'random').mockReturnValueOnce((index + 0.5) / words.length)
    view.rerender(<SpellingTester {...props} isRunning />)
    await act(() => vi.advanceTimersToNextFrame())
    expect(screen.getByAltText(name)).toHaveAttribute(
      'src',
      set === 'firstWords'
        ? expect.stringContaining(`/${id}/${name}.webp`)
        : words[index]!.image
    )
    if (name.includes('-')) expect(screen.getByText('-')).toBeVisible()
    for (const letter of name.toLowerCase().replaceAll(/[ -]/g, '')) {
      fireEvent.click(screen.getByRole('button', { name: letter, exact: true }))
      await act(() => vi.advanceTimersByTimeAsync(450))
    }
    await act(() => vi.advanceTimersByTimeAsync(1100))
    expect(props.onComplete).toHaveBeenCalledOnce()
  }
)
