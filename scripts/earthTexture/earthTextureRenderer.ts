import { EARTH_OCEAN_COLOR } from '../../src/features/dayNightExplorer/earthTextureSize'
import { drawFeatureCollection } from './worldMapCanvas'
import { parseWorldFeatureCollections } from './worldTopology'

export {
  EARTH_OCEAN_COLOR,
  EARTH_TEXTURE_HEIGHT,
  EARTH_TEXTURE_WIDTH,
} from '../../src/features/dayNightExplorer/earthTextureSize'

type EarthTextureContext =
  CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export const renderEarthTexture = (
  context: EarthTextureContext,
  width: number,
  height: number,
  worldData: unknown,
  terrain: ImageBitmap
) => {
  const pattern = context.createPattern(terrain, 'repeat')
  if (!pattern) throw new Error('Could not create the globe terrain pattern')
  // Each repeat covers 90 degrees. Four meet edge-to-edge around the equator.
  pattern.setTransform(
    new DOMMatrix().scale(
      width / (4 * terrain.width),
      height / (2 * terrain.height)
    )
  )

  const project = (longitude: number, latitude: number): [number, number] => [
    ((longitude + 180) / 360) * width,
    ((90 - latitude) / 180) * height,
  ]
  context.fillStyle = EARTH_OCEAN_COLOR
  context.fillRect(0, 0, width, height)
  const { land } = parseWorldFeatureCollections(worldData)
  context.save()
  context.beginPath()
  drawFeatureCollection(context, land, project)
  context.clip()
  context.fillStyle = pattern
  context.fillRect(0, 0, width, height)
  context.restore()
}
