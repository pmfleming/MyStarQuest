import type { CSSProperties, ReactNode } from 'react'
import { uiTokens } from '../../tokens'
import ArtworkMotionSource from './ArtworkMotionSource'
import { responsiveImage } from '../../ui/responsiveImage'
import './actionArtwork.css'

export const ActionImage = ({ src }: { src: string | undefined }) => {
  return (
    <picture style={{ display: 'contents' }}>
      <ArtworkMotionSource src={src} />
      <img
        {...responsiveImage(src, '24px')}
        src={src}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="h-6 w-6 object-contain"
      />
    </picture>
  )
}

export const ActionArtwork = ({
  children,
  scale = uiTokens.listActionArtworkScale,
}: {
  children: ReactNode
  scale?: number
}) => {
  const style: CSSProperties & Record<'--action-artwork-size', string> = {
    '--action-artwork-size': `${scale * 100}%`,
  }
  return (
    <span className="action-artwork" aria-hidden="true" style={style}>
      {children}
    </span>
  )
}
