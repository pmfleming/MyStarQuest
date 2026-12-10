import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { join, posix, relative } from 'node:path'
import sharp from 'sharp'
import type { Plugin } from 'vite'
import {
  IMAGE_VARIANTS_ELEMENT_ID,
  imageVariantFileName,
  type ImageVariantManifest,
} from '../src/ui/imageVariantNames.ts'

/**
 * Artwork that responsiveImage() shows in small fixed slots, and the variant
 * widths worth having for it. Only these get smaller copies: lossless copies
 * of every picture would add hundreds of MB to the app.
 */
export const VARIANT_SOURCES: { widths: number[]; globs: string[] }[] = [
  {
    // Icons, avatars, buttons, weekday and school-calendar artwork (20-200 px).
    widths: [256, 512],
    globs: [
      'src/assets/themes/*/*.webp',
      'src/assets/themes/*/school-events/*.webp',
      'src/assets/calendar/weekdays/*.webp',
      'src/assets/calendar/theatre/*.webp',
      'src/assets/teenie/*.webp',
      'src/assets/teenie/prop/sticker.webp',
      'src/assets/rewards/{lego-pokemon,YoshiEgg,teenieping}.webp',
      'src/assets/global/{cat-camel-cow,teenieping}.webp',
      'src/assets/pokemon/pikachu.webp',
      'src/assets/animal-locations/europe.webp',
      'src/assets/animal-mode-icons/*.webp',
      'src/assets/creature-mode-icons/*/*.webp',
      'src/assets/country-mode-icons/*/*.webp',
    ],
  },
  {
    // Answer pictures in the animal/creature quizzes (120 px slots).
    widths: [512],
    globs: [
      'src/assets/animals/*.webp',
      'src/assets/insects/portraits/*.webp',
      'src/assets/teenie/looks/{choruspings,muff,soldierpings,truth}.webp',
      'src/assets/dinosaurs/cartoon/*.webp',
      'src/assets/dinosaurs/realistic/*.webp',
      'src/assets/punirunes/*.webp',
      'src/assets/countries/flags/*.webp',
    ],
  },
]

export const variantWidthsFor = (sourcePath: string) => {
  const path = sourcePath.replaceAll('\\', '/')
  const widths = VARIANT_SOURCES.filter(({ globs }) =>
    globs.some((glob) => posix.matchesGlob(path, glob))
  ).flatMap(({ widths }) => widths)
  return [...new Set(widths)].sort((a, b) => a - b)
}

const RASTER = /^assets\/[^/]+\.(webp|png|jpe?g)$/
const CACHE = join(process.cwd(), 'node_modules', '.cache', 'image-variants')

// Emits lossless WebP copies at the widths above, only where they are really
// smaller than the original (never for animated images), and lists them in
// index.html so the runtime only offers variants that exist.
export function imageVariantsPlugin(): Plugin {
  let root = process.cwd()
  return {
    name: 'image-variants',
    apply: 'build',
    // After vite:build-html has added index.html, before offlinePlugin hashes it.
    enforce: 'post',
    configResolved(config) {
      root = config.root
    },
    async generateBundle(_options, bundle) {
      await mkdir(CACHE, { recursive: true })
      const assets = Object.values(bundle).flatMap((item) => {
        if (item.type !== 'asset' || !RASTER.test(item.fileName)) return []
        const widths = [
          ...new Set(
            item.originalFileNames.flatMap((name) =>
              variantWidthsFor(relative(root, join(root, name)))
            )
          ),
        ].sort((a, b) => a - b)
        return widths.length ? [{ asset: item, widths }] : []
      })
      const manifest: ImageVariantManifest = {}
      let next = 0
      const worker = async () => {
        while (next < assets.length) {
          const { asset, widths } = assets[next++]
          const source = Buffer.from(asset.source)
          const image = sharp(source, { animated: true })
          const { width: sourceWidth = 0, pages = 1 } = await image.metadata()
          if (pages > 1) continue
          const made = widths.filter((width) => width < sourceWidth)
          if (!made.length) continue
          for (const width of made) {
            this.emitFile({
              type: 'asset',
              fileName: imageVariantFileName(asset.fileName, width),
              source: await variant(source, width),
            })
          }
          manifest[asset.fileName.slice('assets/'.length)] = [
            sourceWidth,
            ...made,
          ]
        }
      }
      await Promise.all(
        Array.from({ length: Math.max(2, availableParallelism()) }, worker)
      )

      const html = bundle['index.html']
      if (html?.type !== 'asset') return
      const sorted = Object.fromEntries(
        Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))
      )
      const json = JSON.stringify(sorted).replaceAll('<', '\\u003c')
      html.source = String(html.source).replace(
        '</head>',
        `  <script type="application/json" id="${IMAGE_VARIANTS_ELEMENT_ID}">${json}</script>\n  </head>`
      )
    },
  }
}

async function variant(source: Buffer, width: number) {
  const key = createHash('sha1').update(source).digest('hex')
  const cached = join(CACHE, `${key}-${width}-lossless.webp`)
  try {
    return await readFile(cached)
  } catch {
    /* Not built yet. */
  }
  const output = await sharp(source)
    .resize({ width, withoutEnlargement: true })
    .webp({ lossless: true, effort: 6 })
    .toBuffer()
  await writeFile(cached, output)
  return output
}
