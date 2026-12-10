import { afterEach, expect, it, vi } from 'vitest'
import { variantWidthsFor } from '../../scripts/imageVariantsPlugin'
import {
  IMAGE_VARIANTS_ELEMENT_ID,
  imageVariantFileName,
} from '../../src/ui/imageVariantNames'
import { responsiveImage, responsiveSrcSet } from '../../src/ui/responsiveImage'

afterEach(() => {
  document.getElementById(IMAGE_VARIANTS_ELEMENT_ID)?.remove()
  vi.resetModules()
})

const manifest = {
  'cat-Ab12Cd34.webp': [1254, 256, 512],
  'flag-Ef56Gh78.webp': [400, 256],
}

it('names variants the way the build plugin emits them', () => {
  expect(imageVariantFileName('assets/cat-Ab12Cd34.webp', 256)).toBe(
    'assets/cat-Ab12Cd34.w256.webp'
  )
  expect(imageVariantFileName('assets/cat-Ab12Cd34.png', 512)).toBe(
    'assets/cat-Ab12Cd34.w512.webp'
  )
})

it('offers only the variants the build made, with real widths', () => {
  expect(responsiveSrcSet('/assets/cat-Ab12Cd34.webp', manifest)).toBe(
    '/assets/cat-Ab12Cd34.w256.webp 256w, /assets/cat-Ab12Cd34.w512.webp 512w, /assets/cat-Ab12Cd34.webp 1254w'
  )
  // Narrower than 512 px: no 512 copy exists, so none is offered.
  expect(responsiveSrcSet('/assets/flag-Ef56Gh78.webp', manifest)).toBe(
    '/assets/flag-Ef56Gh78.w256.webp 256w, /assets/flag-Ef56Gh78.webp 400w'
  )
})

it('keeps a single source for images without variants', () => {
  // Animated, already small or never shown in a small slot.
  expect(responsiveSrcSet('/assets/dance-motion-Zz99.webp', manifest)).toBe(
    undefined
  )
  expect(responsiveSrcSet('/assets/star-Ab12Cd34.svg', manifest)).toBe(
    undefined
  )
  expect(responsiveSrcSet('data:image/webp;base64,AAAA', manifest)).toBe(
    undefined
  )
  expect(responsiveSrcSet('/src/assets/cat.webp', manifest)).toBe(undefined)
  expect(responsiveSrcSet(undefined, manifest)).toBe(undefined)
})

it('reads the list the build writes into index.html', async () => {
  const script = document.createElement('script')
  script.type = 'application/json'
  script.id = IMAGE_VARIANTS_ELEMENT_ID
  script.textContent = JSON.stringify(manifest)
  document.head.append(script)
  const fresh = await import('../../src/ui/responsiveImage')
  expect(fresh.responsiveImage('/assets/cat-Ab12Cd34.webp', '48px')).toEqual({
    srcSet: fresh.responsiveSrcSet('/assets/cat-Ab12Cd34.webp', manifest),
    sizes: '48px',
  })
})

it('offers nothing when the build listed no variants (development)', () => {
  expect(responsiveImage('/assets/cat-Ab12Cd34.webp', '48px')).toEqual({})
})

it('limits variants to artwork used in small slots', () => {
  expect(variantWidthsFor('src/assets/themes/teenie/edit.webp')).toEqual([
    256, 512,
  ])
  expect(variantWidthsFor('src/assets/animals/lion.webp')).toEqual([512])
  expect(variantWidthsFor('src\\assets\\punirunes\\Airun.webp')).toEqual([512])
  expect(variantWidthsFor('src/assets/comic/opening/01-wake-up.webp')).toEqual(
    []
  )
  expect(variantWidthsFor('src/assets/pokemon/charizard.webp')).toEqual([])
})
