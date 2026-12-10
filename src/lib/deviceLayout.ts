/**
 * How the app sits on the screen:
 * - `full-bleed` fills the screen, as in the Android app;
 * - `framed` draws a phone in the middle of a larger screen;
 * - `rotate` asks for a phone held sideways to be turned upright.
 */
export type DeviceLayout = 'full-bleed' | 'framed' | 'rotate'

export type DeviceLayoutInput = {
  isNativePlatform: boolean
  viewportWidth: number
  viewportHeight: number
  /** The screen's shorter side, which stays put when a keyboard opens. */
  screenShortSide: number
  /** Whether the main pointer is a finger, as on phones and tablets. */
  touchFirst: boolean
}

/** A viewport up to this wide is a phone held upright, so the app fills it. */
const FULL_BLEED_MAX_WIDTH = 500
/** A sideways touch viewport up to this tall is too short for the app. */
const ROTATE_MAX_HEIGHT = 500

export const getDeviceLayout = ({
  isNativePlatform,
  viewportWidth,
  viewportHeight,
  screenShortSide,
  touchFirst,
}: DeviceLayoutInput): DeviceLayout => {
  if (isNativePlatform || viewportWidth <= FULL_BLEED_MAX_WIDTH) {
    return 'full-bleed'
  }

  // A tablet's screen is never this short, so its keyboard cannot trigger this.
  const isSidewaysPhone =
    touchFirst &&
    viewportWidth > viewportHeight &&
    viewportHeight <= ROTATE_MAX_HEIGHT &&
    screenShortSide <= ROTATE_MAX_HEIGHT

  return isSidewaysPhone ? 'rotate' : 'framed'
}
