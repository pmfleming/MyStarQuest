import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

// Each entry corresponds to a tile in weather-skies.webp, in reading order.
// The three colors light the shadows, midtones and highlights of the same meadow.
const lighting = {
  cloud: ['#16212e', '#687c79', '#d2dbe1', 0.64],
  rain: ['#101d2e', '#435d68', '#a8bed4', 0.57],
  storm: ['#101528', '#354552', '#a3a6b0', 0.47],
  fog: ['#778992', '#a9b8b7', '#dde5e4', 0.33],
  snow: ['#354560', '#b6c8df', '#ffffff', 0.13],
  ice: ['#2c4660', '#8db7ce', '#f3fcff', 0.24],
  wind: ['#33291e', '#aa8550', '#fff0bd', 0.76],
  heat: ['#493721', '#b99b63', '#fff3c9', 0.7],
  night: ['#080e23', '#22345b', '#798ab6', 0.27],
}

const sourceUrl = async (file) =>
  'data:image/webp;base64,' + (await readFile(file)).toString('base64')

// This function runs on an offline canvas. Only the sky is resampled. Every
// terrain pixel, including each castle spire and paving joint, comes from (x,y)
// in the clear painting. Keep the character and near weather in the live scene.
async function renderLandscapes({ meadowUrl, skiesUrl, lighting }) {
  async function decode(url) {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  }
  const [meadow, skies] = await Promise.all([
    decode(meadowUrl),
    decode(skiesUrl),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = meadow.naturalWidth
  canvas.height = meadow.naturalHeight
  const { width, height } = canvas
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(meadow, 0, 0)
  const base = ctx.getImageData(0, 0, width, height).data
  const tileWidth = skies.width / 3
  const tileHeight = skies.height / 3
  const skyHeight = Math.ceil(height * 0.64)
  const clamp = (n) => Math.min(1, Math.max(0, n))
  const rgb = (hex) =>
    [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  const skyMask = new Float32Array(width * height)
  for (let p = 0; p < width * skyHeight; p++) {
    const i = p * 4
    const [r, g, b] = base.subarray(i, i + 3)
    // Both masters have a pale cyan sky. Feather its antialiased boundary
    // with the trees, distant hills and castle without displacing that boundary.
    skyMask[p] =
      clamp((b - r - 16) / 46) * clamp((b - g - 4) / 19) * clamp((b - 166) / 79)
  }
  const rendered = {}
  for (const [tile, [name, palette]] of Object.entries(lighting).entries()) {
    const [dark, mid, light] = palette.slice(0, 3).map(rgb)
    const chroma = palette[3]
    // Cover the whole sky, down past the lowest visible point on either horizon.
    ctx.drawImage(
      skies,
      (tile % 3) * tileWidth,
      Math.floor(tile / 3) * tileHeight,
      tileWidth,
      tileHeight,
      0,
      0,
      width,
      skyHeight
    )
    const frame = ctx.getImageData(0, 0, width, height)
    const gloss = { rain: 0.38, storm: 0.42, ice: 0.5 }[name] ?? 0
    // Reflect the sky on the original warm-colored paving. The joints and
    // surrounding grass retain their shadows and their exact silhouettes.
    const skyPixels = gloss ? frame.data.slice(0, skyHeight * width * 4) : null
    for (let p = 0; p < skyMask.length; p++) {
      const i = p * 4
      const luma =
        0.2126 * base[i] + 0.7152 * base[i + 1] + 0.0722 * base[i + 2]
      const lower = luma < 127.5 ? dark : mid
      const upper = luma < 127.5 ? mid : light
      const t = luma / 127.5 - (luma < 127.5 ? 0 : 1)
      const x = p % width
      const y = Math.floor(p / width)
      const paving =
        y > height * 0.73 && y < height * 0.96
          ? clamp((base[i] - base[i + 1]) / 22) * clamp((luma - 90) / 110)
          : 0
      const reflection = paving * gloss
      const skyRow = Math.max(
        0,
        Math.min(skyHeight - 1, Math.floor((height * 0.96 - y) * 2.5))
      )
      for (let c = 0; c < 3; c++) {
        let terrain =
          lower[c] + (upper[c] - lower[c]) * t + (base[i + c] - luma) * chroma
        if (skyPixels && reflection) {
          terrain +=
            (skyPixels[(skyRow * width + x) * 4 + c] - terrain) * reflection
        }
        frame.data[i + c] = terrain + (frame.data[i + c] - terrain) * skyMask[p]
      }
    }
    ctx.putImageData(frame, 0, 0)
    rendered[name] = canvas.toDataURL('image/webp', 0.9).split(',')[1]
  }
  return rendered
}

const skiesUrl = await sourceUrl(
  new URL('./weather-skies.webp', import.meta.url)
)
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  for (const theme of ['princess', 'teenie']) {
    const directory = new URL(
      `../src/assets/themes/${theme}/weather/`,
      import.meta.url
    )
    const meadowUrl = await sourceUrl(new URL('environment.webp', directory))
    const variants = await page.evaluate(renderLandscapes, {
      meadowUrl,
      skiesUrl,
      lighting,
    })
    for (const [name, encoded] of Object.entries(variants)) {
      await writeFile(
        new URL(`landscapes/${name}.webp`, directory),
        Buffer.from(encoded, 'base64')
      )
    }
  }
} finally {
  await browser.close()
}
