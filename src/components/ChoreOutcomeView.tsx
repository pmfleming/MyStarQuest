import MotionImage from './ui/MotionImage'
import { useTheme } from '../contexts/ThemeContext'
import { getThemeAsset } from '../ui/themeAssets'
import { uiTokens } from '../tokens'
import './ui/artworkMotion.css'

type ChoreOutcomeViewProps = {
  imageSrc?: string
  outcome: 'success' | 'failure'
  successAlt?: string
  failureAlt?: string
}

const ChoreOutcomeView = ({
  imageSrc,
  outcome,
  successAlt = 'All done!',
  failureAlt = 'Try again!',
}: ChoreOutcomeViewProps) => {
  const { theme } = useTheme()
  const { outcomeContainerRadius, quizOutcomeImageMaxWidth } =
    uiTokens.activityTokens
  const announcement = outcome === 'success' ? successAlt : failureAlt
  const fillsCard = outcome === 'success'

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: `${uiTokens.cardOutcomeBodyHeight}px`,
        borderRadius: `${outcomeContainerRadius}px`,
        boxSizing: 'border-box',
      }}
      role="status"
      aria-live="polite"
      aria-label={announcement}
    >
      <MotionImage
        decoding="async"
        src={
          imageSrc ??
          (outcome === 'success'
            ? getThemeAsset(theme.id, 'quizCorrectImage')
            : getThemeAsset(theme.id, 'quizIncorrectImage'))
        }
        alt=""
        aria-hidden="true"
        className={`artwork-outcome-${outcome}`}
        style={{
          position: fillsCard ? 'absolute' : undefined,
          inset: fillsCard ? 0 : undefined,
          width: '100%',
          height: fillsCard ? '100%' : undefined,
          maxWidth: fillsCard ? 'none' : `${quizOutcomeImageMaxWidth}px`,
          maxHeight: fillsCard ? 'none' : '100%',
          objectFit: fillsCard ? 'cover' : 'contain',
          objectPosition: 'center',
          display: 'block',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
    </div>
  )
}

export default ChoreOutcomeView
