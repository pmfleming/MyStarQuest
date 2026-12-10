import { afterEach, expect, it, vi } from 'vitest'
import { imageVariantFileName } from '../../src/ui/imageVariantNames'
import { responsiveImage, responsiveSrcSet } from '../../src/ui/responsiveImage'

afterEach(() => vi.unstubAllEnvs())

it('names variants the way the build plugin emits them', () => {
  expect(imageVariantFileName('assets/cat-Ab12Cd34.webp', 256)).toBe(
    'assets/cat-Ab12Cd34.w256.webp'
  )
  expect(imageVariantFileName('assets/cat-Ab12Cd34.png', 512)).toBe(
    'assets/cat-Ab12Cd34.w512.webp'
  )
})

it('offers the smaller variants for built raster artwork', () => {
  vi.stubEnv('PROD', true)
  expect(responsiveSrcSet('/assets/cat-Ab12Cd34.webp')).toBe(
    '/assets/cat-Ab12Cd34.w256.webp 256w, /assets/cat-Ab12Cd34.w512.webp 512w, /assets/cat-Ab12Cd34.webp 1024w'
  )
  expect(responsiveImage('/assets/cat-Ab12Cd34.webp', '48px')).toMatchObject({
    sizes: '48px',
  })
})

it('keeps a single source for SVG, inline and development images', () => {
  vi.stubEnv('PROD', true)
  expect(responsiveSrcSet('/assets/star-Ab12Cd34.svg')).toBeUndefined()
  expect(responsiveSrcSet('data:image/webp;base64,AAAA')).toBeUndefined()
  expect(responsiveImage(undefined, '48px')).toEqual({})
  vi.stubEnv('PROD', false)
  expect(responsiveSrcSet('/src/assets/cat.webp')).toBeUndefined()
})
