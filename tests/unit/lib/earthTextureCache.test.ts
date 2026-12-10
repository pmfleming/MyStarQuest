import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getImageData = vi.fn(() => ({ data: new Uint8ClampedArray(16) }))
const drawImage = vi.fn()
const close = vi.fn()

class TextureCanvas {
  constructor(
    public width: number,
    public height: number
  ) {}
  getContext() {
    return { drawImage, getImageData }
  }
}

describe('Earth texture session cache', () => {
  beforeEach(() => {
    vi.resetModules()
    getImageData.mockClear()
    drawImage.mockClear()
    close.mockClear()
    vi.stubGlobal('OffscreenCanvas', TextureCanvas)
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ close }))
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('decodes the baked texture once and shares it across visits', async () => {
    const fetchTexture = vi.fn(async () => new Response(new Blob(['webp'])))
    vi.stubGlobal('fetch', fetchTexture)
    const { loadEarthTexturePixels } =
      await import('../../../src/features/dayNightExplorer/earthTextureCache')

    const first = await loadEarthTexturePixels()
    expect(first.pixels).toBeInstanceOf(Uint8Array)
    expect(first.generateMipmaps).toBe(false)
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2048, 1024)
    expect(close).toHaveBeenCalledOnce()
    expect(await loadEarthTexturePixels()).toBe(first)
    expect(fetchTexture).toHaveBeenCalledOnce()
  })

  it('allows a later visit to retry a failed load', async () => {
    const fetchTexture = vi
      .fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue(new Response(new Blob(['webp'])))
    vi.stubGlobal('fetch', fetchTexture)
    const { loadEarthTexturePixels } =
      await import('../../../src/features/dayNightExplorer/earthTextureCache')

    await expect(loadEarthTexturePixels()).rejects.toThrow('Offline')
    await expect(loadEarthTexturePixels()).resolves.toMatchObject({
      generateMipmaps: false,
    })
    expect(fetchTexture).toHaveBeenCalledTimes(2)
  })
})
