import { getWeatherScene, type WeatherConditions } from './weatherConditions'

import {
  getWeatherCode,
  getPrecipitationKind,
  getPrecipitationLevel,
  type WeatherLevel,
  type PrecipitationKind,
} from './weatherCodes'
export type { WeatherLevel, PrecipitationKind } from './weatherCodes'

// This is the independent input to the compositor. Future exploration controls
// can change any one field while retaining the others and the live response.
export type WeatherVisuals = {
  available: boolean
  temperature: number | null
  precipitation: PrecipitationKind
  precipitationLevel: WeatherLevel
  windLevel: WeatherLevel
  cloudLevel: WeatherLevel
  isDay: boolean
  fog: boolean
  thunder: boolean
}

const EMPTY_WEATHER_VISUALS: WeatherVisuals = {
  available: false,
  temperature: null,
  precipitation: 'none',
  precipitationLevel: 0,
  windLevel: 0,
  cloudLevel: 0,
  isDay: true,
  fog: false,
  thunder: false,
}

export const getWeatherWindLevel = (speed: number): WeatherLevel =>
  speed >= 40 ? 3 : speed >= 20 ? 2 : speed >= 5 ? 1 : 0

// Draw garments in order, with outerwear over the base tunic.
const outfits = [
  {
    description: 'an expedition parka, scarf, tights and snow boots',
    layers: ['boots', 'parka', 'scarf'],
  },
  {
    description: 'a quilted parka, tights and snow boots',
    layers: ['boots', 'parka'],
  },
  {
    description: 'a lined coat, scarf, tights and snow boots',
    layers: ['boots', 'coat', 'scarf'],
  },
  { description: 'a lined coat and scarf', layers: ['coat', 'scarf'] },
  { description: 'a fleece-trimmed coat', layers: ['coat'] },
  { description: 'a knitted cardigan', layers: ['cardigan'] },
  { description: 'a summer dress and cardigan', layers: ['dress', 'cardigan'] },
  { description: 'a floral summer dress', layers: ['dress'] },
  { description: 'a floral dress and straw visor', layers: ['dress', 'visor'] },
  {
    description: 'a lightweight sundress and sun visor, with a water bottle',
    layers: ['sundress', 'visor', 'water-bottle'],
  },
] as const

export type WeatherGarment =
  | (typeof outfits)[number]['layers'][number]
  | 'rain-jacket-very-cold'
  | 'rain-jacket-cold'
  | 'rain-jacket'
  | 'rain-jacket-hot'
  | 'snowsuit'

function selectOutfit(
  band: number,
  effectiveTemperature: number,
  precipitation: PrecipitationKind
): { description: string; layers: readonly WeatherGarment[] } {
  const wet = precipitation !== 'none'
  const liquidRain =
    precipitation === 'rain' || precipitation === 'freezing-rain'
  if (
    !liquidRain &&
    (effectiveTemperature <= -10 || (wet && effectiveTemperature <= 0))
  ) {
    return {
      description: 'an insulated snowsuit, earmuffs, mittens and snow boots',
      layers: ['snowsuit'],
    }
  }
  if (!wet) {
    const outfit = outfits[band]
    if (!outfit) throw new RangeError(`No outfit for temperature band ${band}`)
    return outfit
  }
  if (band === outfits.length - 1) {
    return {
      description:
        'a vented waterproof rain jacket over a sundress, with a water bottle',
      layers: ['sundress', 'rain-jacket-hot', 'water-bottle'],
    }
  }
  if (effectiveTemperature <= 5) {
    return {
      description: 'a padded waterproof rain parka, tights and boots',
      layers: ['boots', 'rain-jacket-very-cold'],
    }
  }
  if (effectiveTemperature < 15) {
    return effectiveTemperature < 10
      ? {
          description: 'a lined waterproof rain jacket, tights and boots',
          layers: ['boots', 'rain-jacket-cold'],
        }
      : {
          description: 'a lined waterproof rain jacket',
          layers: ['rain-jacket-cold'],
        }
  }
  if (effectiveTemperature < 25) {
    return {
      description: 'a jade waterproof rain jacket',
      layers: ['rain-jacket'],
    }
  }
  return {
    description: 'a vented short-sleeved waterproof rain jacket',
    layers: ['rain-jacket-hot'],
  }
}

export function getWeatherOutfit(visuals: WeatherVisuals) {
  // An educational layering rule, not a meteorological wind-chill calculation.
  const windLayers = Math.max(0, visuals.windLevel - 1)
  const temperature = visuals.temperature ?? 18
  const effectiveTemperature = temperature - windLayers * 5
  // Keep sun protection and water available in extreme heat even on windy days.
  const band = Math.max(
    0,
    temperature >= 35
      ? outfits.length - 1
      : Math.floor((effectiveTemperature + 10) / 5)
  )
  const waterproof =
    visuals.precipitationLevel > 0 && visuals.precipitation !== 'none'
  return {
    band,
    waterproof,
    ...selectOutfit(
      band,
      effectiveTemperature,
      waterproof ? visuals.precipitation : 'none'
    ),
  }
}

const severeThunderScenes = new Set(['thunderstorm', 'hail'])

export function getWeatherVisuals(
  conditions: WeatherConditions | null
): WeatherVisuals {
  if (!conditions) return EMPTY_WEATHER_VISUALS
  const code = getWeatherCode(conditions.weatherCode)
  if (!code || getWeatherScene(conditions) === 'unavailable')
    return EMPTY_WEATHER_VISUALS
  const rain = (conditions.rain ?? 0) + (conditions.showers ?? 0)
  const snow = conditions.snowfall ?? 0
  const precipitation = getPrecipitationKind(code.precipitation, rain, snow)
  const precipitationLevel = getPrecipitationLevel(
    precipitation,
    code.level,
    rain,
    snow
  )
  const speed = conditions.windSpeed ?? 0
  const windLevel = getWeatherWindLevel(speed)
  return {
    available: true,
    temperature: conditions.temperature,
    precipitation,
    precipitationLevel,
    windLevel,
    cloudLevel: code.cloudLevel,
    isDay: conditions.isDay ?? true,
    fog: code.scene === 'fog',
    thunder: severeThunderScenes.has(code.scene),
  }
}
