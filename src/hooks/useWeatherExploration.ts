import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  formatTemperature,
  getWeatherScene,
  WEATHER_LABELS,
  type WeatherConditions,
} from '../lib/weather/weatherConditions'
import { getWeatherVisuals } from '../lib/weather/weatherVisuals'
import {
  getExploredConditions,
  getSkyStage,
  type WeatherSettings,
} from '../lib/weather/exploredWeather'
import {
  readTimeExplorerState,
  saveTimeExplorerState,
} from '../features/dayNightExplorer/timeExplorerStorage'
import type { ExplorerCityId } from '../features/dayNightExplorer/dayNightExplorerOptions'

export function useWeatherExploration(
  cityId: ExplorerCityId,
  data: WeatherConditions | null
) {
  const [state, setState] = useState<{
    cityId: string
    settings: WeatherSettings | null
  }>(() => {
    const saved = readTimeExplorerState().weather
    const draft = saved?.cityId === cityId ? saved.draft : null
    return {
      cityId,
      settings: draft
        ? {
            temperature: draft.visuals.temperature ?? 18,
            windSpeed: draft.windSpeed ?? 0,
            sky: getSkyStage(draft.visuals),
          }
        : null,
    }
  })
  if (state.cityId !== cityId) setState({ cityId, settings: null })
  const settings = state.cityId === cityId ? state.settings : null
  const conditions = useMemo(
    () => (settings ? getExploredConditions(settings) : data),
    [settings, data]
  )
  const visuals = useMemo(
    () => ({
      ...getWeatherVisuals(conditions),
      temperature: conditions?.temperature ?? null,
    }),
    [conditions]
  )
  const windSpeed = conditions?.windSpeed ?? null
  const sky = settings?.sky ?? getSkyStage(visuals)
  const scene = conditions ? getWeatherScene(conditions) : 'unavailable'
  const isExploring = settings !== null

  useEffect(() => {
    saveTimeExplorerState({
      weather: isExploring ? { cityId, draft: { visuals, windSpeed } } : null,
    })
  }, [cityId, isExploring, visuals, windSpeed])

  const adjust = useCallback(
    (
      change:
        | Partial<WeatherSettings>
        | ((settings: WeatherSettings) => Partial<WeatherSettings>)
    ) => {
      setState((previous) => {
        const current = previous.cityId === cityId ? previous.settings : null
        const base = current ?? {
          temperature: visuals.temperature ?? 18,
          windSpeed: windSpeed ?? 0,
          sky,
        }
        return {
          cityId,
          settings: {
            ...base,
            ...(typeof change === 'function' ? change(base) : change),
          },
        }
      })
    },
    [cityId, visuals.temperature, windSpeed, sky]
  )
  const reset = useCallback(
    () => setState({ cityId, settings: null }),
    [cityId]
  )
  return useMemo(
    () => ({ visuals, sky, windSpeed, isExploring, scene, adjust, reset }),
    [visuals, sky, windSpeed, isExploring, scene, adjust, reset]
  )
}

export type WeatherExploration = ReturnType<typeof useWeatherExploration>

export function getExplorationDescription({
  scene,
  visuals,
  windSpeed,
}: WeatherExploration) {
  const precipitation =
    visuals.precipitationLevel === 0
      ? 'no precipitation'
      : `${['', 'light', 'moderate', 'heavy'][visuals.precipitationLevel]} ${visuals.precipitation.replace('-', ' ')}`
  return `${WEATHER_LABELS[scene]}, ${formatTemperature(visuals.temperature)}, ${windSpeed ?? 0} km/h wind, ${precipitation}`
}
