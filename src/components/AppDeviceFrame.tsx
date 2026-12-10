import { type CSSProperties, type ReactNode } from 'react'
import type { Theme } from '../contexts/ThemeContext'
import type { DeviceLayout } from '../lib/deviceLayout'
import { uiTokens } from '../tokens'
import { RotatePhonePrompt } from './RotatePhonePrompt'

type AppDeviceFrameProps = {
  theme: Theme
  layout: DeviceLayout
  browserFrameHeight: number
  children: ReactNode
  contentClassName?: string
  contentStyle?: CSSProperties
}

// Only the framed layout draws a phone. Every other layout renders exactly what
// the Android app does, and the children keep their place in the tree so a
// change of layout never remounts them. A sideways phone covers them with the
// rotate prompt instead.
export const AppDeviceFrame = ({
  theme,
  layout,
  browserFrameHeight,
  children,
  contentClassName = 'relative flex w-full flex-col overflow-hidden',
  contentStyle,
}: AppDeviceFrameProps) => {
  const isFramed = layout === 'framed'

  return (
    <div
      className={`flex w-full overflow-hidden transition-colors duration-500 ${
        isFramed
          ? 'items-center justify-center p-5'
          : 'native-safe-area-frame items-stretch justify-start'
      }`}
      style={{
        height: '100dvh',
        background: isFramed ? '#000' : theme.colors.bg,
        boxSizing: 'border-box',
      }}
    >
      <div
        className={contentClassName}
        data-app-device-frame
        inert={layout === 'rotate'}
        style={{
          height: isFramed ? `${browserFrameHeight}px` : '100%',
          maxWidth: isFramed ? `${uiTokens.deviceMaxWidth}px` : '100%',
          borderRadius: isFramed ? '40px' : '0px',
          boxShadow: isFramed ? '0 0 0 12px #1a1a2e, 0 0 0 14px #333' : 'none',
          background: theme.colors.bg,
          backgroundImage: theme.bgPattern,
          fontFamily: theme.fonts.body,
          color: theme.colors.text,
          width: '100%',
          ...contentStyle,
        }}
      >
        {children}
      </div>
      {layout === 'rotate' && <RotatePhonePrompt theme={theme} />}
    </div>
  )
}
