import { motionArtworkSrc } from '../../ui/motionArtwork'

/**
 * Put inside a <picture>, before its <img>, to play the artwork's baked
 * animation when one exists. People who ask for reduced motion keep the still.
 */
export default function ArtworkMotionSource({ src }: { src?: string }) {
  const motion = motionArtworkSrc(src)
  return motion ? (
    // A picture with display: contents must only contribute the img to flex/grid.
    <source
      hidden
      media="(prefers-reduced-motion: no-preference)"
      srcSet={motion}
    />
  ) : null
}
