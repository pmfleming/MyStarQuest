import { expect, it } from 'vitest'
import {
  getDeviceLayout,
  type DeviceLayoutInput,
} from '../../../src/lib/deviceLayout'

const phone = { screenShortSide: 412, touchFirst: true }
const tablet = { screenShortSide: 768, touchFirst: true }
const desktop = { screenShortSide: 1080, touchFirst: false }

const layoutFor = (
  device: Pick<DeviceLayoutInput, 'screenShortSide' | 'touchFirst'>,
  viewportWidth: number,
  viewportHeight: number,
  isNativePlatform = false
) =>
  getDeviceLayout({
    ...device,
    viewportWidth,
    viewportHeight,
    isNativePlatform,
  })

it('always fills the screen in the Android app, even held sideways', () => {
  expect(layoutFor(phone, 412, 915, true)).toBe('full-bleed')
  expect(layoutFor(phone, 915, 412, true)).toBe('full-bleed')
  expect(layoutFor(tablet, 1024, 768, true)).toBe('full-bleed')
})

it('fills an upright phone browser, including while its keyboard is open', () => {
  expect(layoutFor(phone, 412, 915)).toBe('full-bleed')
  expect(layoutFor({ screenShortSide: 390, touchFirst: true }, 390, 844)).toBe(
    'full-bleed'
  )
  expect(layoutFor(phone, 412, 380)).toBe('full-bleed')
})

it('fills a narrow desktop window whatever the pointer', () => {
  expect(layoutFor(desktop, 400, 900)).toBe('full-bleed')
  expect(layoutFor(desktop, 500, 300)).toBe('full-bleed')
})

it('asks for a sideways phone to be turned upright', () => {
  expect(layoutFor(phone, 915, 412)).toBe('rotate')
  expect(layoutFor({ screenShortSide: 390, touchFirst: true }, 844, 390)).toBe(
    'rotate'
  )
  expect(layoutFor(phone, 915, 200)).toBe('rotate')
})

it('keeps the phone frame in a short, wide desktop window', () => {
  expect(layoutFor(desktop, 1280, 400)).toBe('framed')
  expect(layoutFor({ ...phone, touchFirst: false }, 915, 412)).toBe('framed')
  expect(layoutFor(desktop, 1440, 900)).toBe('framed')
})

it('keeps the phone frame on a tablet either way up, even with its keyboard open', () => {
  expect(layoutFor(tablet, 768, 1024)).toBe('framed')
  expect(layoutFor(tablet, 1024, 768)).toBe('framed')
  expect(layoutFor(tablet, 1024, 420)).toBe('framed')
})
