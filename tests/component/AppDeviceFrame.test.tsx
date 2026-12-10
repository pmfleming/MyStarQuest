import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AppDeviceFrame } from '../../src/components/AppDeviceFrame'
import { themes } from '../../src/contexts/ThemeContext'
import { useDeviceFrame } from '../../src/hooks/useDeviceFrame'

const device = vi.hoisted(() => ({ native: false, touch: true }))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => device.native },
}))

const NATIVE_FRAME_CLASS =
  'flex w-full overflow-hidden transition-colors duration-500 native-safe-area-frame items-stretch justify-start'

beforeEach(() => {
  device.native = false
  device.touch = true
  vi.spyOn(Screen.prototype, 'width', 'get').mockReturnValue(412)
  vi.spyOn(Screen.prototype, 'height', 'get').mockReturnValue(915)
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: device.touch,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  resizeViewport(412, 915)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function resizeViewport(width: number, height: number) {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  act(() => {
    window.dispatchEvent(new Event('resize'))
  })
}

function Taps() {
  const [taps, setTaps] = useState(0)
  return (
    <button type="button" onClick={() => setTaps((count) => count + 1)}>
      Taps {taps}
    </button>
  )
}

function Fixture() {
  const { layout, browserFrameHeight } = useDeviceFrame()
  return (
    <AppDeviceFrame
      theme={themes.teenie}
      layout={layout}
      browserFrameHeight={browserFrameHeight}
    >
      <Taps />
    </AppDeviceFrame>
  )
}

const frame = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-app-device-frame]')!

it('renders the Android app frame unchanged, even held sideways', () => {
  device.native = true
  resizeViewport(915, 412)
  const { container } = render(<Fixture />)
  expect(frame(container).parentElement!.className).toBe(NATIVE_FRAME_CLASS)
  expect(frame(container).style.height).toBe('100%')
  expect(frame(container).style.borderRadius).toBe('0px')
  expect(frame(container)).not.toHaveAttribute('inert')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('covers a sideways phone with the rotate prompt and keeps the app mounted', () => {
  const { container } = render(<Fixture />)
  const button = screen.getByRole('button', { name: 'Taps 0' })
  fireEvent.click(button)
  expect(frame(container).parentElement!.className).toBe(NATIVE_FRAME_CLASS)
  expect(frame(container).style.borderRadius).toBe('0px')
  expect(screen.queryByRole('alert')).toBeNull()

  resizeViewport(915, 412)
  expect(screen.getByRole('alert')).toHaveTextContent('Turn your phone upright')
  expect(frame(container)).toHaveAttribute('inert')
  expect(frame(container).parentElement!.className).toBe(NATIVE_FRAME_CLASS)

  resizeViewport(412, 915)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(frame(container)).not.toHaveAttribute('inert')
  expect(screen.getByRole('button', { name: 'Taps 1' })).toBe(button)
})

it('keeps the drawn phone for a short, wide desktop window', () => {
  device.touch = false
  vi.spyOn(Screen.prototype, 'width', 'get').mockReturnValue(1920)
  vi.spyOn(Screen.prototype, 'height', 'get').mockReturnValue(1080)
  resizeViewport(1280, 400)
  const { container } = render(<Fixture />)
  expect(frame(container).style.borderRadius).toBe('40px')
  expect(frame(container).style.maxWidth).toBe('414px')
  expect(frame(container).parentElement!.className).toContain('p-5')
  expect(screen.queryByRole('alert')).toBeNull()
})
