import type { ComponentPropsWithoutRef } from 'react'
import ArtworkMotionSource from './ArtworkMotionSource'

type MotionImageProps = ComponentPropsWithoutRef<'img'> & {
  enabled?: boolean
}

/** Keep the original responsive image as the fallback and layout anchor. */
export default function MotionImage({
  enabled = true,
  ...image
}: MotionImageProps) {
  return (
    <picture style={{ display: 'contents' }}>
      {enabled && <ArtworkMotionSource src={image.src} />}
      <img {...image} />
    </picture>
  )
}
