import { createContext, use } from 'react'
import { responsiveImage } from '../../ui/responsiveImage'

// actionArtwork.css scales pictures to 150-300 % of their button, so their
// rendered width is not known where they are made: they keep the full-size
// source instead of a size variant that would be upscaled.
export const InActionArtwork = createContext(false)

/** srcSet/sizes for an <img>, unless ActionArtwork scales it. */
export const useActionArtworkImage = (
  src: string | undefined,
  sizes: string
) => (use(InActionArtwork) ? {} : responsiveImage(src, sizes))
