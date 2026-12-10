import type { Theme } from '../contexts/ThemeContext'
import { getThemeAsset, type ThemeAssetRole } from './themeAssets'

const historyRoles: Record<string, ThemeAssetRole> = {
  completed: 'quizCorrectImage',
  rewards: 'rewardsIcon',
  tests: 'mathsIcon',
  chores: 'choresIcon',
}

export const historyIcon = (theme: Theme, kind: string) =>
  getThemeAsset(theme.id, historyRoles[kind] ?? 'calendarIcon')
