import type { WeatherConditions } from './weatherConditions'
import { getWeatherWindLevel, type WeatherVisuals } from './weatherVisuals'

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

function explorerWeatherCode(
  sky: SkyStage,
  temperature: number,
  wind: number,
  coolNight: boolean
) {
  switch (sky) {
    case 'clear':
      return 0
    case 'mist':
      return 45
    case 'cloudy':
      return coolNight || wind === 0 ? 2 : 3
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

// These are explorer scene combinations. Live weather keeps the provider's sky and time of day.
export function getExploredConditions({
  temperature,
  windSpeed,
  sky,
}: WeatherSettings): WeatherConditions {
  const wind = getWeatherWindLevel(windSpeed)
  const coolNight = temperature > 5 && temperature <= 10 && wind <= 1
  const mixed = temperature > 0 && temperature <= 2
  return {
    weatherCode: explorerWeatherCode(sky, temperature, wind, coolNight),
    temperature,
    windSpeed,
    isDay: !(coolNight && (sky === 'clear' || sky === 'cloudy')),
    rain: temperature > 0 ? rainfall[sky] : 0,
    showers: 0,
    snowfall: rainfall[sky] > 0 && mixed ? 0.1 : 0,
  }
}
