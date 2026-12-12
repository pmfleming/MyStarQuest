import { ActionImage } from '../components/ui/ActionArtwork'
import { getMealChoreTitle } from '../lib/mealTime'
import { getThemeAsset, hasIllustratedTheme } from './themeAssets'
import { getChoreImage } from '../assets/chores/assets'
import { getPresetChoreOverviewImage } from './choreOverviewAssets'
import { getTaskTypeIcon } from './taskTypeIcons'
import { isInChoreStage, shouldUseResetUtility } from './choreModeDefinitions'
import type { ListRowDescriptor } from '../components/ui/standardActionListTypes'
import {
  createPresetActivityPrimaryAction,
  createPresetDinnerPrimaryAction,
  createPresetTestPrimaryAction,
  createPresetUtilityAction,
} from './presetChoreActions'
import { createUnifiedChoreState } from './unifiedChoreState'
import {
  renderUnifiedChoreHeader,
  renderUnifiedChoreItem,
} from './unifiedChoreItemRenderer'
import type {
  UnifiedChoreDeps,
  UnifiedChoreItem,
} from './unifiedChoreDescriptorTypes'

export type { UnifiedChoreDeps } from './unifiedChoreDescriptorTypes'

export function createUnifiedChoreDescriptor(
  deps: UnifiedChoreDeps
): ListRowDescriptor<UnifiedChoreItem> {
  const state = createUnifiedChoreState(deps)

  return {
    renderHeader: (item) => renderUnifiedChoreHeader(deps, state, item),
    renderItem: (item) => renderUnifiedChoreItem(deps, state, item),
    getStarCount: (item) => {
      const stage = state.getStage(item)
      if (isInChoreStage(stage)) return undefined
      const type = item.taskType
      if (
        (type === 'standard' && getChoreImage(item.imageKey, deps.theme.id)) ||
        getPresetChoreOverviewImage(type, deps.theme.id)
      ) {
        return undefined
      }
      return type === 'watertoiletcheck'
        ? state.getWaterToiletDelta(item)
        : item.starValue
    },
    isHighlighted: (item) => state.getStage(item) === 'completed',
    getPrimaryAction: (item) => {
      const stage = state.getStage(item)
      const type = item.taskType
      if (deps.canReset === false && stage === 'completed')
        return {
          label: 'Completed',
          hideButton: true,
          disabled: true,
          onClick: () => {},
        }

      if (type === 'standard') {
        const isItemCompleted = state.isCompleted(item)
        return {
          label: 'Give stars',
          ariaLabel: `Give stars for ${item.title}`,
          icon: (
            <ActionImage
              src={
                isItemCompleted
                  ? getThemeAsset(deps.theme.id, 'activeIcon')
                  : (getChoreImage(item.imageKey, deps.theme.id) ??
                    getThemeAsset(deps.theme.id, 'giveStarIcon'))
              }
            />
          ),
          disabled: isItemCompleted,
          hideButton: isItemCompleted,
          variant: 'primary',

          onClick: (selected) => deps.onComplete?.(selected),
        }
      }

      if (type === 'eating') {
        return createEatingPrimaryAction(deps, item, stage)
      }

      if (type === 'watertoiletcheck') {
        const action = createPresetActivityPrimaryAction<UnifiedChoreItem>({
          choreType: type,
          stage,
          icon: (
            <ActionImage
              src={getPresetChoreOverviewImage(type, deps.theme.id)}
            />
          ),
          onReset: (selected) => deps.onReset?.(selected),
          onFinish: (selected) => deps.onComplete?.(selected),
          onStart: (selected) => enterOrComplete(deps, selected),
        })
        return { ...action, ariaLabel: `${action.label} ${item.title}` }
      }

      const action = createPresetTestPrimaryAction<UnifiedChoreItem>({
        choreType: type,
        stage,
        icon: <ActionImage src={getTaskTypeIcon(type, deps.theme.id)} />,
        onReset: (selected) => deps.onReset?.(selected),
        onCheck: (selected) => deps.onCheck?.(type, selected.id),
        onStart: (selected) => enterOrComplete(deps, selected),
      })
      return { ...action, ariaLabel: `${action.label} ${item.title}` }
    },
    getUtilityAction: (item) => {
      const stage = state.getStage(item)
      if (deps.canReset === false && shouldUseResetUtility(stage))
        return undefined
      if (deps.hideDeleteUtility && !shouldUseResetUtility(stage)) {
        return undefined
      }

      return createPresetUtilityAction<UnifiedChoreItem>({
        stage,
        resetAriaLabel: `Reset ${getMealChoreTitle(item, deps.mealPeriod)}`,
        deleteAriaLabel: `Delete ${getMealChoreTitle(item, deps.mealPeriod)}`,
        onReset: (selected) => deps.onReset?.(selected),
        onDelete: (selected) => deps.onDeleteTask?.(selected.id),
      })
    },
  }
}

const createEatingPrimaryAction = (
  deps: UnifiedChoreDeps,
  item: UnifiedChoreItem,
  stage: ReturnType<ReturnType<typeof createUnifiedChoreState>['getStage']>
) => {
  const isActive = deps.activeIds.has(item.id)
  const isFinished = stage === 'completed'
  const isCoolingDown = (deps.biteCooldowns?.[item.id] ?? 0) > Date.now()

  const action = createPresetDinnerPrimaryAction<UnifiedChoreItem>({
    stage,
    isTimerRunning: isActive,
    icon: (
      <ActionImage
        src={eatingActionIcon(deps, isActive, isFinished, isCoolingDown)}
      />
    ),
    disabled: isActive && isCoolingDown,
    onReset: (selected) => deps.onReset?.(selected),
    onBite: (selected) => deps.onApplyBite?.(selected),
    onStart: (selected) => deps.onStartDinner?.(selected),
  })
  return {
    ...action,
    ariaLabel: `${action.label} ${getMealChoreTitle(item, deps.mealPeriod)}`,
  }
}

const eatingActionIcon = (
  deps: UnifiedChoreDeps,
  isActive: boolean,
  isFinished: boolean,
  isCoolingDown: boolean
) => {
  if (isFinished) return getThemeAsset(deps.theme.id, 'plateImage')
  if (hasIllustratedTheme(deps.theme.id) && isActive) {
    if (
      isCoolingDown &&
      deps.theme.id === 'teenie' &&
      deps.mealPeriod === 'dinner'
    ) {
      return getThemeAsset(deps.theme.id, 'biteIcon')
    }
    return deps.activeMealIcon ?? getThemeAsset(deps.theme.id, 'biteIcon')
  }
  return getPresetChoreOverviewImage('eating', deps.theme.id, deps.mealPeriod)
}

const enterOrComplete = (deps: UnifiedChoreDeps, item: UnifiedChoreItem) => {
  if (deps.onEnterChore) return deps.onEnterChore(item)
  return deps.onComplete?.(item)
}
