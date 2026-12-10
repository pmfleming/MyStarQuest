// Renders the 3D globe's themed Earth textures, from scripts/data/world-50m-2024.json,
// with the app's own renderer, and saves them as lossless WebPs the app loads
// directly. Run after changing the terrain artwork, map data, or renderer:
//   node scripts/bake-earth-texture.mjs
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { createServer } from 'vite'

const root = new URL('../', import.meta.url)
const worldData = await readFile(
  new URL('scripts/data/world-50m-2024.json', root),
  'utf8'
)

const server = await createServer({
  root: root.pathname.replace(/^\/([A-Za-z]:)/, '$1'),
  logLevel: 'error',
  server: { port: 0, strictPort: false },
})
await server.listen()
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'vite.svg')
  for (const themeId of ['princess', 'teenie']) {
    const output = new URL(
      `src/assets/global/earth-texture-${themeId}.webp`,
      root
    )
    const base64 = await page.evaluate(
      async ({ data, themeId }) => {
        const renderer =
          await import('/src/features/dayNightExplorer/earthTextureRenderer.ts')
        const canvas = new OffscreenCanvas(
          renderer.EARTH_TEXTURE_WIDTH,
          renderer.EARTH_TEXTURE_HEIGHT
        )
        const response = await fetch(`/scripts/data/terrain-${themeId}.webp`)
        if (!response.ok)
          throw new Error(`Missing terrain artwork for ${themeId}`)
        const terrain = await createImageBitmap(await response.blob())
        renderer.renderEarthTexture(
          canvas.getContext('2d'),
          canvas.width,
          canvas.height,
          JSON.parse(data),
          terrain
        )
        terrain.close()
        const png = await canvas.convertToBlob({ type: 'image/png' })
        const bytes = new Uint8Array(await png.arrayBuffer())
        let binary = ''
        for (const byte of bytes) binary += String.fromCharCode(byte)
        return btoa(binary)
      },
      { data: worldData, themeId }
    )
    const webp = await sharp(Buffer.from(base64, 'base64'))
      .webp({ lossless: true, effort: 6 })
      .toBuffer()
    await writeFile(output, webp)
    console.log(`Wrote ${output.pathname} (${webp.length} bytes)`)
  }
} finally {
  await browser.close()
  await server.close()
}
