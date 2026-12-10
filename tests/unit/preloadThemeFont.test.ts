import { afterEach, expect, it } from 'vitest'
import { preloadThemeFont } from '../../src/lib/preloadThemeFont'

const preloadedFont = () =>
  document.head.querySelector<HTMLLinkElement>('link[rel="preload"][as="font"]')

afterEach(() => {
  localStorage.clear()
  document.head.replaceChildren()
})

it('preloads the font of the stored child theme', () => {
  localStorage.setItem(
    'mystarquest:active-child:user-1',
    JSON.stringify({ id: 'child-1', themeId: 'teenie', ownerUid: 'user-1' })
  )
  preloadThemeFont()
  expect(preloadedFont()?.href).toContain('Nunito')
  expect(preloadedFont()?.crossOrigin).toBe('anonymous')
})

it('falls back to the princess font without a usable stored theme', () => {
  localStorage.setItem('mystarquest:active-child:user-1', '{not json')
  preloadThemeFont()
  expect(preloadedFont()?.href).toContain('Merienda')
})
