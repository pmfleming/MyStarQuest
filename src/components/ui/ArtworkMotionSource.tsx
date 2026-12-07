import { motionArtworkSrc } from '../../ui/motionArtwork'

/**
 * Put inside a <picture>, before its <img>, to play the artwork's baked
 * animation when one exists. People who ask for reduced motion keep the still.
 */
export default function ArtworkMotionSource({ src }: { src?: string }) {
  const motion = motionArtworkSrc(src)
  return motion ? (
    <source media="(prefers-reduced-motion: no-preference)" srcSet={motion} />
  ) : null
}
