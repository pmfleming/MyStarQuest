// Renders the 3D globe's Earth texture once, from scripts/data/world-50m-2024.json,
// with the app's own renderer, and saves it as a lossless WebP the app loads
// directly. Run after changing the map data or earthTextureRenderer.ts:
//   node scripts/bake-earth-texture.mjs
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { createServer } from 'vite'

const root = new URL('../', import.meta.url)
const output = new URL('src/assets/global/earth-texture.webp', root)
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
  const base64 = await page.evaluate(async (data) => {
    const renderer =
      await import('/src/features/dayNightExplorer/earthTextureRenderer.ts')
    const canvas = new OffscreenCanvas(
      renderer.EARTH_TEXTURE_WIDTH,
      renderer.EARTH_TEXTURE_HEIGHT
    )
    renderer.renderEarthTexture(
      canvas.getContext('2d'),
      canvas.width,
      canvas.height,
      JSON.parse(data)
    )
    const png = await canvas.convertToBlob({ type: 'image/png' })
    const bytes = new Uint8Array(await png.arrayBuffer())
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return btoa(binary)
  }, worldData)
  const webp = await sharp(Buffer.from(base64, 'base64'))
    .webp({ lossless: true, effort: 6 })
    .toBuffer()
  await writeFile(output, webp)
  console.log(`Wrote ${output.pathname} (${webp.length} bytes)`)
} finally {
  await browser.close()
  await server.close()
}
