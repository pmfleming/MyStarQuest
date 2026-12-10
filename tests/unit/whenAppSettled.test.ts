import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { whenAppSettled } from '../../src/lib/whenAppSettled'

vi.mock('../../src/lib/afterFirstPaint', () => ({
  afterFirstPaint: (callback: () => void) => callback(),
}))

const loading = (lazy = false) => {
  const image = document.createElement('img')
  if (lazy) image.loading = 'lazy'
  Object.defineProperty(image, 'complete', { value: false, configurable: true })
  document.body.append(image)
  return image
}

beforeEach(() => {
  vi.useFakeTimers()
  performance.clearMarks()
})

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
})

it('waits for the first route and its eager pictures before starting', () => {
  const callback = vi.fn()
  whenAppSettled(callback)
  expect(callback).not.toHaveBeenCalled()

  const picture = loading()
  loading(true)
  performance.mark('msq:route-mounted')
  window.dispatchEvent(new Event('msq:route-mounted'))
  expect(callback).not.toHaveBeenCalled()

  Object.defineProperty(picture, 'complete', { value: true })
  picture.dispatchEvent(new Event('load'))
  expect(callback).toHaveBeenCalledOnce()
  vi.advanceTimersByTime(20_000)
  expect(callback).toHaveBeenCalledOnce()
})

it('starts anyway when the first screen never settles', () => {
  const callback = vi.fn()
  whenAppSettled(callback)
  vi.advanceTimersByTime(9_999)
  expect(callback).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(callback).toHaveBeenCalledOnce()
})
