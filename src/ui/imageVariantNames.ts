// Shared by the build plugin (scripts/imageVariantsPlugin.ts) and the runtime.
export const IMAGE_VARIANT_WIDTHS = [256, 512] as const

export const imageVariantFileName = (fileName: string, width: number) =>
  fileName.replace(/\.(webp|png|jpe?g)$/, `.w${width}.webp`)
