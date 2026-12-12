import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ActivityPlayArea } from '../../src/components/ui/ActivityControls'
import MotionImage from '../../src/components/ui/MotionImage'
import TimeExplorerCalendarIcon from '../../src/components/TimeExplorerCalendarIcon'
import { themes } from '../../src/contexts/ThemeContext'
import { getThemeAsset } from '../../src/ui/themeAssets'

it.each([
  'confirmExitImage',
  'continueActivityImage',
  'lockedRewardIcon',
] as const)(
  'pairs the shared Teenieping %s with its animation and still fallback',
  (role) => {
    const src = getThemeAsset('teenie', role)
    const { container } = render(<MotionImage src={src} alt="" />)
    const source = container.querySelector('source')
    expect(source).toHaveAttribute(
      'media',
      '(prefers-reduced-motion: no-preference)'
    )
    expect(source).toHaveAttribute(
      'srcset',
      src.replace('.webp', '-motion.webp')
    )
    expect(container.querySelector('img')).toHaveAttribute('src', src)
  }
)

it('only animates the most recent result when another answer arrives', () => {
  const props = {
    theme: themes.teenie,
    correctIcon: getThemeAsset('teenie', 'quizCorrectImage'),
    incorrectIcon: getThemeAsset('teenie', 'quizIncorrectImage'),
    children: null,
  }
  const { container, rerender } = render(
    <ActivityPlayArea {...props} results={['correct']} />
  )
  expect(container.querySelector('source')?.srcset).toContain(
    'quiz-correct-motion'
  )
  rerender(<ActivityPlayArea {...props} results={['correct', 'incorrect']} />)
  expect(container.querySelectorAll('source')).toHaveLength(1)
  expect(container.querySelector('source')?.srcset).toContain(
    'quiz-incorrect-motion'
  )
  expect(container.querySelectorAll('img')).toHaveLength(2)
})

it('keeps the calendar label separate from the animated princess', () => {
  const { container } = render(
    <TimeExplorerCalendarIcon dateLabel="12 Dec" themeId="princess" />
  )
  expect(container.querySelector('source')?.srcset).toContain(
    'calendar-character-motion'
  )
  expect(container.querySelector('svg > text')).toHaveTextContent('12 Dec')
})
