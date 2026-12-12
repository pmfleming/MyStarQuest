import MotionImage from './ui/MotionImage'
import { AsyncButton } from './ui/AsyncButton'
import StarDisplay from './ui/StarDisplay'
import { getMonitorTile } from '../ui/waterToiletAssets'
import type { ToiletStatus, WaterLevel } from '../data/types'
import type { Theme } from '../contexts/ThemeContext'
import { uiTokens } from '../tokens'
import type { CSSProperties } from 'react'

type WaterToiletMonitorProps = {
  theme: Theme
  waterLevel: WaterLevel
  toiletStatus: ToiletStatus
  starDelta: number
  isInteractive: boolean
  isCompleted?: boolean
  onCycleWater?: () => void | Promise<void>
  onCycleToilet?: () => void | Promise<void>
}

const WaterToiletMonitor = ({
  theme,
  waterLevel,
  toiletStatus,
  starDelta,
  isInteractive,
  isCompleted = false,
  onCycleWater,
  onCycleToilet,
}: WaterToiletMonitorProps) => {
  const tiles = [
    { ...getMonitorTile(theme, waterLevel), id: 'water', cycle: onCycleWater },
    {
      ...getMonitorTile(theme, toiletStatus),
      id: 'toilet',
      cycle: onCycleToilet,
    },
  ]

  const isActuallyInteractive = isInteractive && !isCompleted

  const tileStyle: CSSProperties = {
    display: 'flex',
    minHeight: '176px',
    width: '100%',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    borderRadius: `${uiTokens.surfaceRadius}px`,
    border: `4px solid ${theme.colors.accent}`,
    background:
      theme.id === 'princess'
        ? `linear-gradient(180deg, ${theme.colors.surface} 0%, #FDF2F8 100%)`
        : theme.colors.surface,
    boxShadow:
      theme.id === 'princess'
        ? `0 10px 0 ${theme.colors.accent}, 0 14px 24px rgba(131, 24, 67, 0.12)`
        : `0 8px 20px ${theme.colors.primary}22`,
    padding: '16px',
    cursor: isActuallyInteractive ? 'pointer' : 'default',
    transition: 'transform 180ms ease, box-shadow 180ms ease',
    opacity: isCompleted ? 0.9 : 1,
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '14px',
        }}
      >
        {tiles.map(({ id, image, label, fallback, cycle }) => (
          <AsyncButton
            key={id}
            type="button"
            onClick={cycle}
            disabled={!isActuallyInteractive}
            aria-label={label}
            style={tileStyle}
          >
            {image ? (
              <MotionImage
                decoding="async"
                src={image}
                alt={label}
                style={{
                  width: '100%',
                  maxWidth: '108px',
                  maxHeight: '108px',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <span style={{ fontSize: '2.5rem' }}>{fallback}</span>
            )}
          </AsyncButton>
        ))}
      </div>

      <StarDisplay
        theme={theme}
        count={starDelta}
        animate={false}
        emptyContent={null}
      />
    </div>
  )
}

export default WaterToiletMonitor
