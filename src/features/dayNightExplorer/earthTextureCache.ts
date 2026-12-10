import earthTextureUrl from '../../assets/global/earth-texture.webp?url'
import { EARTH_TEXTURE_HEIGHT, EARTH_TEXTURE_WIDTH } from './earthTextureSize'

const TEXTURE_LOAD_TIMEOUT_MS = 15000

export type CachedEarthTexture = {
  pixels: Uint8Array
  generateMipmaps: boolean
}

// The texture is baked ahead of time (scripts/bake-earth-texture.mjs), so a
// visit only downloads and decodes one image instead of fetching 1.3 MB of map
// data and rasterising every country.
// One 8 MiB pixel buffer (and one in-flight load) per application session.
// Consumers may upload these pixels, but must not mutate or transfer the buffer.
let pixelsPromise: Promise<CachedEarthTexture> | undefined

export const loadEarthTexturePixels = (): Promise<CachedEarthTexture> => {
  if (!pixelsPromise) {
    pixelsPromise = buildEarthTexturePixels().catch((error: unknown) => {
      pixelsPromise = undefined
      throw error
    })
  }
  return pixelsPromise
}

const downloadTexture = async () => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TEXTURE_LOAD_TIMEOUT_MS)
  try {
    const response = await fetch(earthTextureUrl, { signal: controller.signal })
    if (!response.ok) {
      throw new Error(`Earth texture request failed with ${response.status}`)
    }
    return await response.blob()
  } finally {
    clearTimeout(timeout)
  }
}

const decode = async (blob: Blob): Promise<CanvasImageSource> => {
  if (typeof createImageBitmap === 'function') {
    // Decodes off the main thread; the texture is opaque sRGB.
    return createImageBitmap(blob, {
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none',
    })
  }
  const image = new Image()
  const url = URL.createObjectURL(blob)
  try {
    image.src = url
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

const createCanvas = () => {
  if (typeof OffscreenCanvas !== 'undefined')
    return new OffscreenCanvas(EARTH_TEXTURE_WIDTH, EARTH_TEXTURE_HEIGHT)
  const canvas = document.createElement('canvas')
  canvas.width = EARTH_TEXTURE_WIDTH
  canvas.height = EARTH_TEXTURE_HEIGHT
  return canvas
}

const buildEarthTexturePixels = async (): Promise<CachedEarthTexture> => {
  const source = await decode(await downloadTexture())
  const canvas = createCanvas()
  try {
    const context = canvas.getContext('2d', { willReadFrequently: true }) as
      CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null
    if (!context) throw new Error('2D canvas is unavailable')
    context.drawImage(source, 0, 0, EARTH_TEXTURE_WIDTH, EARTH_TEXTURE_HEIGHT)
    const { data } = context.getImageData(
      0,
      0,
      EARTH_TEXTURE_WIDTH,
      EARTH_TEXTURE_HEIGHT
    )
    // Same sampling as the previous worker-built texture.
    return { pixels: new Uint8Array(data.buffer), generateMipmaps: false }
  } finally {
    if ('close' in source) source.close()
    // Release the temporary canvas backing store; only the pixel cache remains.
    canvas.width = 0
    canvas.height = 0
  }
}
