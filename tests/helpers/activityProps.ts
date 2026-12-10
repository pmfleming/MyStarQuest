import { vi } from 'vitest'
import { themes } from '../../src/contexts/ThemeContext'

/**
 * The props every activity tester shares, with fresh spies for its
 * callbacks. Pass what the test cares about; it overrides the defaults.
 */
export const activityProps = <Extra extends object>(extra: Extra) => ({
  theme: themes.princess,
  totalProblems: 1,
  starReward: 1,
  isRunning: false,
  onAdjustProblems: vi.fn(),
  onStarsChange: vi.fn(),
  onComplete: vi.fn(),
  ...extra,
})
