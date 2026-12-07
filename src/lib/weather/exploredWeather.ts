import type { WeatherConditions } from './weatherConditions'
import {
  getWeatherWindLevel,
  type WeatherLevel,
  type WeatherVisuals,
} from './weatherVisuals'

export const skyStages = [
  'clear',
  'mist',
  'cloudy',
  'light',
  'moderate',
  'heavy',
] as const
export type SkyStage = (typeof skyStages)[number]
export type WeatherSettings = {
  temperature: number
  windSpeed: number
  sky: SkyStage
  cloudLevel?: WeatherLevel
}

export function getSkyStage(visuals: WeatherVisuals): SkyStage {
  if (visuals.precipitationLevel > 0)
    return (['clear', 'light', 'moderate', 'heavy'] as const)[
      visuals.precipitationLevel
    ]
  if (visuals.fog) return 'mist'
  return visuals.cloudLevel >= 2 ? 'cloudy' : 'clear'
}

const rainfall: Record<SkyStage, number> = {
  clear: 0,
  cloudy: 0,
  mist: 0,
  light: 1,
  moderate: 3,
  heavy: 8,
}

function explorerWeatherCode(sky: SkyStage, temperature: number, wind: number) {
  switch (sky) {
    case 'clear':
      return 0
    case 'mist':
      return 45
    case 'cloudy':
      return wind === 0 ? 2 : 3
    case 'light':
      if (temperature <= -3) return 71
      return temperature <= 0 ? 56 : 51
    case 'moderate':
      return temperature <= 0 ? 73 : 63
    case 'heavy':
      if (temperature <= 0) return 75
      if (wind !== 3 || temperature <= 2) return 65
      return temperature < 15 ? 99 : 95
  }
}

export function getExploredConditions(
  { temperature, windSpeed, sky, cloudLevel }: WeatherSettings,
  isDay: boolean
): WeatherConditions {
  const wind = getWeatherWindLevel(windSpeed)
  const mixed = temperature > 0 && temperature <= 2
  return {
    // WMO codes 0–3 describe dry sky cover. Keep the observed cover when
    // the thermometer is the only control being adjusted.
    weatherCode:
      cloudLevel !== undefined && (sky === 'clear' || sky === 'cloudy')
        ? cloudLevel
        : explorerWeatherCode(sky, temperature, wind),
    temperature,
    windSpeed,
    isDay,
    rain: temperature > 0 ? rainfall[sky] : 0,
    showers: 0,
    snowfall: rainfall[sky] > 0 && mixed ? 0.1 : 0,
  }
}
