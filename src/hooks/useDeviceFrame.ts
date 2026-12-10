import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { getDeviceLayout, type DeviceLayout } from '../lib/deviceLayout'
import { uiTokens } from '../tokens'

const TOUCH_FIRST_QUERY = '(hover: none) and (pointer: coarse)'

const getBrowserFrameHeight = (isNativePlatform: boolean) => {
  if (isNativePlatform || typeof window === 'undefined') {
    return uiTokens.deviceMinHeight
  }

  const outerPadding = 40
  const availableScreenHeight =
    window.screen?.availHeight ?? window.screen?.height
  const visibleViewportHeight =
    window.visualViewport?.height ?? window.innerHeight
  const preferredHeight = availableScreenHeight ?? visibleViewportHeight
  const fittedHeight = Math.max(
    320,
    Math.min(uiTokens.deviceMinHeight, preferredHeight - outerPadding)
  )
  const safeViewportHeight = Math.max(320, visibleViewportHeight - outerPadding)

  return Math.min(fittedHeight, safeViewportHeight)
}

// The root element's client size is the layout viewport, which pinch-zoom
// leaves alone, unlike window.innerWidth on some browsers.
const getLayout = (isNativePlatform: boolean): DeviceLayout => {
  if (isNativePlatform) return 'full-bleed'
  if (typeof window === 'undefined') return 'framed'

  const root = document.documentElement
  return getDeviceLayout({
    isNativePlatform,
    viewportWidth: root.clientWidth || window.innerWidth,
    viewportHeight: root.clientHeight || window.innerHeight,
    screenShortSide: Math.min(
      window.screen?.width ?? 0,
      window.screen?.height ?? 0
    ),
    touchFirst: window.matchMedia?.(TOUCH_FIRST_QUERY).matches ?? false,
  })
}

export const useDeviceFrame = () => {
  const isNativePlatform = Capacitor.isNativePlatform()
  const [layout, setLayout] = useState<DeviceLayout>(() =>
    getLayout(isNativePlatform)
  )
  const [browserFrameHeight, setBrowserFrameHeight] = useState<number>(() =>
    getBrowserFrameHeight(isNativePlatform)
  )

  useEffect(() => {
    if (isNativePlatform || typeof window === 'undefined') return

    const touchFirst = window.matchMedia?.(TOUCH_FIRST_QUERY)
    const updateLayout = () => {
      const nextLayout = getLayout(false)
      setLayout(nextLayout)
      // Only the drawn phone follows the visible viewport, which shrinks under
      // zoom and the keyboard; full-bleed layouts size themselves in CSS.
      if (nextLayout === 'framed') {
        setBrowserFrameHeight(getBrowserFrameHeight(false))
      }
    }

    window.addEventListener('resize', updateLayout)
    window.visualViewport?.addEventListener('resize', updateLayout)
    touchFirst?.addEventListener?.('change', updateLayout)

    return () => {
      window.removeEventListener('resize', updateLayout)
      window.visualViewport?.removeEventListener('resize', updateLayout)
      touchFirst?.removeEventListener?.('change', updateLayout)
    }
  }, [isNativePlatform])

  return { layout, browserFrameHeight }
}
