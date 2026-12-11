import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AnimalTester from '../../src/components/AnimalTester'
import { themes } from '../../src/contexts/ThemeContext'
import { TEENIEPING_KNOWLEDGE } from '../../src/data/teeniepingKnowledge'
import { CHOICE_FEEDBACK_TIMING } from '../../src/components/ui/choiceFeedback'
import { activityProps } from '../helpers/activityProps'

vi.mock('../../src/lib/celebrate', () => ({ celebrateSuccess: vi.fn() }))

const props = () =>
  activityProps({
    starReward: 3,
    onExit: vi.fn(),
  })
const selectTeeniepings = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('radio', { name: 'Teeniepings' }))
    await vi.dynamicImportSettled()
  })
}

describe('Teenieping collection', () => {
  it('excludes alternate forms from distractors and reveals appearance last', async () => {
    vi.useFakeTimers()
    try {
      const p = { ...props(), theme: themes.teenie }
      const { rerender } = render(<AnimalTester {...p} />)
      await selectTeeniepings()
      fireEvent.click(screen.getByRole('radio', { name: '1 Player' }))
      fireEvent.click(screen.getByRole('radio', { name: 'Hard' }))
      rerender(<AnimalTester {...p} isRunning />)
      expect(
        screen.queryByRole('radiogroup', { name: 'Creature collection' })
      ).not.toBeInTheDocument()
      expect(screen.getByLabelText(/^THEME:/)).toBeInTheDocument()
      expect(screen.queryByLabelText(/^LOOKS:/)).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Next clue' }))
      expect(screen.getByLabelText(/^PROP:/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Next clue' }))
      expect(screen.getByLabelText(/^MAGIC:/)).toBeInTheDocument()
      expect(screen.queryByLabelText(/^LOOKS:/)).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Next clue' }))
      const looksImage = screen
        .getByLabelText(/^LOOKS:/)
        .querySelector('img')
        ?.getAttribute('src')
      const current = TEENIEPING_KNOWLEDGE.find(
        (item) => item.clueImages.looks === looksImage
      )!
      expect(current).toBeDefined()
      const choices = within(
        screen.getByLabelText('Teenieping choices')
      ).getAllByRole('button')
      expect(choices.length).toBeGreaterThan(1)
      const candidates = choices.map((choice) =>
        TEENIEPING_KNOWLEDGE.find(
          (item) => item.name === choice.getAttribute('aria-label')
        )!
      )
      expect(candidates.every(Boolean)).toBe(true)
      expect(
        candidates.filter((item) => item.identity === current.identity)
      ).toHaveLength(1)
      const wrong = choices.find(
        (choice) => choice.getAttribute('aria-label') !== current.name
      )!
      fireEvent.click(wrong)
      act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.wrongMs))
      expect(wrong).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: current.name }))
      act(() => vi.advanceTimersByTime(CHOICE_FEEDBACK_TIMING.correctMs))
      expect(p.onComplete).toHaveBeenCalledOnce()
    } finally {
      vi.useRealTimers()
    }
  })
})
