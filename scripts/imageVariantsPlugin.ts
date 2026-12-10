import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import type { Plugin } from 'vite'
import {
  IMAGE_VARIANT_WIDTHS,
  imageVariantFileName,
} from '../src/ui/imageVariantNames.ts'

const RASTER = /^assets\/[^/]+\.(webp|png|jpe?g)$/
const CACHE = join(process.cwd(), 'node_modules', '.cache', 'image-variants')

// Every built raster image gets smaller WebP siblings so <img srcSet> can pick
// one that fits the slot. Images already narrower than a width, and animated
// images, get a copy: the browser can rely on each variant existing.
export function imageVariantsPlugin(): Plugin {
  return {
    name: 'image-variants',
    apply: 'build',
    async generateBundle(_options, bundle) {
      await mkdir(CACHE, { recursive: true })
      const assets = Object.values(bundle).filter(
        (item) =>
          item.type === 'asset' &&
          RASTER.test(item.fileName) &&
          !/\.w\d+\.webp$/.test(item.fileName)
      )
      let next = 0
      const worker = async () => {
        while (next < assets.length) {
          const asset = assets[next++]
          if (asset.type !== 'asset') continue
          const source = Buffer.from(asset.source)
          for (const width of IMAGE_VARIANT_WIDTHS) {
            this.emitFile({
              type: 'asset',
              fileName: imageVariantFileName(asset.fileName, width),
              source: await variant(source, width),
            })
          }
        }
      }
      await Promise.all(
        Array.from({ length: Math.max(2, availableParallelism()) }, worker)
      )
    },
  }
}

async function variant(source: Buffer, width: number) {
  const key = createHash('sha1').update(source).digest('hex')
  const cached = join(CACHE, `${key}-${width}.webp`)
  try {
    return await readFile(cached)
  } catch {
    /* Not built yet. */
  }
  const image = sharp(source, { animated: true })
  const { width: sourceWidth = 0, pages = 1, format } = await image.metadata()
  const output =
    pages > 1 || (sourceWidth <= width && format === 'webp')
      ? source
      : await image
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 80, alphaQuality: 90, effort: 4 })
          .toBuffer()
  await writeFile(cached, output)
  return output
}
