import type { Theme } from '../../contexts/ThemeContext'
import { uiTokens } from '../../tokens'
import ActionButton from '../ui/ActionButton'

export default function AnimalNavigationButton({
  direction,
  label,
  theme,
  onClick,
  disabled = false,
}: {
  direction: 'previous' | 'next'
  label: string
  theme: Theme
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <ActionButton
      label={label}
      icon={null}
      theme={theme}
      color={theme.colors.primary}
      onClick={onClick}
      disabled={disabled}
      hideArrow
      content={
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <path
            d={
              direction === 'previous'
                ? 'M30 10 16 24l14 14'
                : 'm18 10 14 14-14 14'
            }
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      }
      styleOverride={{
        minHeight: uiTokens.listActionHeight,
        height: uiTokens.listActionHeight,
        margin: 0,
        padding: 0,
        justifyContent: 'center',
      }}
    />
  )
}
