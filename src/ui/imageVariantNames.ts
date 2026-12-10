// Shared by the build plugin (scripts/imageVariantsPlugin.ts) and the runtime.

/** id of the JSON <script> the build adds to index.html. */
export const IMAGE_VARIANTS_ELEMENT_ID = 'msq-image-variants'

/**
 * Built file name (`name-hash.webp`, under /assets/) -> `[original width,
 * ...variant widths]`. Only images that really have smaller copies appear.
 */
export type ImageVariantManifest = Record<string, number[]>

export const imageVariantFileName = (fileName: string, width: number) =>
  fileName.replace(/\.(webp|png|jpe?g)$/, `.w${width}.webp`)
