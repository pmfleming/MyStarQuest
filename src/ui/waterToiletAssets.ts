import {
  getThemeAsset,
  hasIllustratedTheme,
  type ThemeAssetRole,
} from './themeAssets'
import type { Theme } from '../contexts/ThemeContext'
import type { ToiletStatus, WaterLevel } from '../data/types'
import type { WaterToiletOutcome } from '../lib/choreLogic'

const monitorTiles = {
  full: { label: 'Full flask', fallback: '💧💧💧', role: 'flaskFullImage' },
  twothirds: {
    label: 'Two-thirds full flask',
    fallback: '💧💧',
    role: 'flaskTwoThirdsImage',
  },
  onethird: {
    label: 'One-third full flask',
    fallback: '💧',
    role: 'flaskOneThirdImage',
  },
  empty: { label: 'Empty flask', fallback: '🫙', role: 'drinkSuccessImage' },
  notpeepee: {
    label: 'Has not gone to the toilet',
    fallback: '🚫',
    role: 'notPeePeeImage',
  },
  didpeepee: {
    label: 'Has gone to the toilet',
    fallback: '✅',
    role: 'didPeePeeImage',
  },
} satisfies Record<
  WaterLevel | ToiletStatus,
  { label: string; fallback: string; role: ThemeAssetRole }
>

export function getMonitorTile(theme: Theme, state: WaterLevel | ToiletStatus) {
  const { role, ...tile } = monitorTiles[state]
  return {
    ...tile,
    image: hasIllustratedTheme(theme.id) ? getThemeAsset(theme.id, role) : null,
  }
}

export const getWaterToiletOutcomeImage = (
  theme: Theme,
  outcome: WaterToiletOutcome
) => {
  if (!hasIllustratedTheme(theme.id)) return undefined
  return outcome === 'success'
    ? getThemeAsset(theme.id, 'drinkSuccessImage')
    : getThemeAsset(theme.id, 'notPeePeeImage')
}
