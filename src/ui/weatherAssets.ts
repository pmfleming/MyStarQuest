import type {
  WeatherGarment,
  WeatherLevel,
} from '../lib/weather/weatherVisuals'
import type { SolarPhase } from '../lib/solar'
import type { ThemeId } from './themeOptions'
import { createAssetResolver } from '../data/assetCatalog'
import type { WeatherScene } from '../lib/weather/weatherConditions'
import meadow from '../assets/weather/meadow-foreground.webp'

import calm from '../assets/weather/controls/wind-calm.webp'
import breeze from '../assets/weather/controls/wind-light.webp'
import moderate from '../assets/weather/controls/wind-moderate.webp'
import strong from '../assets/weather/controls/wind-strong.webp'

import cloud from '../assets/weather/controls/cloud.webp'
import raindrop from '../assets/weather/controls/raindrop.webp'
import snowflake from '../assets/weather/controls/snowflake.webp'
import hailstone from '../assets/weather/controls/hailstone.webp'

export const precipitationArt = { cloud, raindrop, snowflake, hailstone }
export const windsocks = [calm, breeze, moderate, strong] as const

const artwork = import.meta.glob<string>(
  '../assets/themes/*/weather/{environment.webp,layers/*.webp,landscapes/*.webp,options/{sun,moon,mist}.webp}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
)

const asset = createAssetResolver(
  artwork,
  '../assets/themes/',
  'Missing weather artwork'
)

const foreground = createAssetResolver(
  import.meta.glob<string>('../assets/weather/foregrounds/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  '../assets/weather/foregrounds/',
  'Missing weather foreground'
)

// Several conditions share terrain; precipitation, lighting and foregrounds distinguish them.
const scenery = {
  sunny: ['meadow', 'meadow'],
  'partly-cloudy': ['meadow', 'meadow'],
  overcast: ['cloud', 'meadow'],
  drizzle: ['cloud', 'rain'],
  rain: ['rain', 'rain'],
  'heavy-rain': ['storm', 'rain'],
  thunderstorm: ['storm', 'wind'],
  hail: ['storm', 'ice'],
  fog: ['fog', 'rain'],
  sleet: ['rain', 'snow'],
  'freezing-rain': ['ice', 'ice'],
  snow: ['snow', 'snow'],
  'heavy-snow': ['snow', 'snow'],
  windy: ['wind', 'wind'],
  hot: ['heat', 'heat'],
  cold: ['meadow', 'meadow'],
  'clear-night': ['night', 'night'],
  'partly-cloudy-night': ['night', 'night'],
  unavailable: ['meadow', 'meadow'],
} as const satisfies Record<WeatherScene, readonly [string, string]>

export function getWeatherScenery(
  theme: ThemeId,
  scene: WeatherScene,
  phase: SolarPhase,
  cloudLevel: WeatherLevel
) {
  const [landscape, foregroundType] = scenery[scene]
  let sky = landscape
  // The heat painting contains a midday sun; the night painting contains a moon.
  if (['hot', 'windy', 'cold'].includes(scene) && cloudLevel === 3)
    sky = 'cloud'
  else if (sky === 'heat' && (phase !== 'day' || cloudLevel >= 2))
    sky = 'meadow'
  if (phase === 'night' && (sky === 'meadow' || sky === 'wind')) sky = 'night'
  const ground =
    sky === 'night' && foregroundType === 'meadow' ? 'night' : foregroundType
  return {
    background: asset(
      `${theme}/weather/${sky === 'meadow' ? 'environment' : 'landscapes/' + sky}.webp`
    ),
    foreground: ground === 'meadow' ? meadow : foreground(`${ground}.webp`),
    moonlit: sky === 'night',
    showSun: phase === 'day' && cloudLevel < 3 && sky !== 'heat',
  }
}

export const getSkyControlImage = (
  theme: ThemeId,
  symbol: 'sun' | 'moon' | 'mist'
) => asset(`${theme}/weather/options/${symbol}.webp`)

export const getWeatherLayer = (
  theme: ThemeId,
  layer: WeatherGarment | 'base'
) => asset(`${theme}/weather/layers/${layer}.webp`)
