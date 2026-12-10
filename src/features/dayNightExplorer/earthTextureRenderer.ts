import { drawFeatureCollection } from './worldMapCanvas'
import { parseWorldFeatureCollections } from './worldTopology'

import { EARTH_OCEAN_COLOR } from './earthTextureSize'

export {
  EARTH_OCEAN_COLOR,
  EARTH_TEXTURE_HEIGHT,
  EARTH_TEXTURE_WIDTH,
} from './earthTextureSize'

type EarthTextureContext =
  CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export const renderEarthTexture = (
  context: EarthTextureContext,
  width: number,
  height: number,
  worldData: unknown
) => {
  context.fillStyle = EARTH_OCEAN_COLOR
  context.fillRect(0, 0, width, height)

  const { land, countries } = parseWorldFeatureCollections(worldData)
  const project = (longitude: number, latitude: number): [number, number] => [
    ((longitude + 180) / 360) * width,
    ((90 - latitude) / 180) * height,
  ]

  context.beginPath()
  drawFeatureCollection(context, land, project)
  context.fillStyle = '#2ed573'
  context.fill()

  context.beginPath()
  drawFeatureCollection(context, countries, project)
  context.strokeStyle = 'rgba(0, 80, 0, 0.4)'
  context.lineWidth = 1
  context.stroke()
}
