import { afterEach, expect, it, vi } from 'vitest'
import { prefersReducedMotion } from '../../src/lib/reducedMotion'

afterEach(() => vi.unstubAllGlobals())

it('follows the reduced-motion media query and treats a missing one as full motion', () => {
  vi.stubGlobal('matchMedia', undefined)
  expect(prefersReducedMotion()).toBe(false)
  const query = vi.fn((media: string) => ({ media, matches: true }))
  vi.stubGlobal('matchMedia', query)
  expect(prefersReducedMotion()).toBe(true)
  expect(query).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
})
