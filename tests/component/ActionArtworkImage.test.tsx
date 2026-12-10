import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { IMAGE_VARIANTS_ELEMENT_ID } from '../../src/ui/imageVariantNames'

afterEach(() => {
  document.getElementById(IMAGE_VARIANTS_ELEMENT_ID)?.remove()
  vi.resetModules()
})

it('keeps the full-size picture when ActionArtwork scales it', async () => {
  const script = document.createElement('script')
  script.type = 'application/json'
  script.id = IMAGE_VARIANTS_ELEMENT_ID
  script.textContent = JSON.stringify({ 'cat-Ab12Cd34.webp': [1254, 256] })
  document.head.append(script)
  const { ActionArtwork, ActionImage } =
    await import('../../src/components/ui/ActionArtwork')
  const { container } = render(
    <>
      <ActionImage src="/assets/cat-Ab12Cd34.webp" />
      <ActionArtwork>
        <ActionImage src="/assets/cat-Ab12Cd34.webp" />
      </ActionArtwork>
    </>
  )
  const [plain, scaled] = container.querySelectorAll('img')
  expect(plain.getAttribute('srcset')).toBe(
    '/assets/cat-Ab12Cd34.w256.webp 256w, /assets/cat-Ab12Cd34.webp 1254w'
  )
  expect(scaled.hasAttribute('srcset')).toBe(false)
})
