import { themes } from '../contexts/ThemeContext'
import { isThemeId, type ThemeId } from '../data/themeIds'

// Written by ActiveChildProvider as `${prefix}:${userId}`.
const ACTIVE_CHILD_PREFIX = 'mystarquest:active-child:'

const storedThemeId = (): ThemeId => {
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)
      if (!key?.startsWith(ACTIVE_CHILD_PREFIX)) continue
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
      const themeId =
        stored && typeof stored === 'object' && 'themeId' in stored
          ? stored.themeId
          : undefined
      if (isThemeId(themeId)) return themeId
    }
  } catch {
    /* Storage may be unavailable; fall back to the default theme. */
  }
  return 'princess'
}

// Fonts are only requested once themed text renders, after sign-in and saved
// data. Start the likely theme's font with the app code instead, so the first
// screen does not swap fonts.
export function preloadThemeFont() {
  if (typeof document === 'undefined') return
  const link = document.createElement('link')
  link.rel = 'preload'
  link.setAttribute('as', 'font')
  link.type = 'font/woff2'
  link.crossOrigin = 'anonymous'
  link.href = themes[storedThemeId()].fontHref
  document.head.append(link)
}
