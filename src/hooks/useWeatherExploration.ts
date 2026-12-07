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
import type { SolarPhase } from '../lib/solar'

export function useWeatherExploration(
  cityId: ExplorerCityId,
  data: WeatherConditions | null,
  phase: SolarPhase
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
            cloudLevel: draft.visuals.cloudLevel,
          }
        : null,
    }
  })
  if (state.cityId !== cityId) setState({ cityId, settings: null })
  const settings = state.cityId === cityId ? state.settings : null
  const isDay = phase !== 'night'
  const conditions = useMemo(() => {
    if (settings) return getExploredConditions(settings, isDay)
    return data && { ...data, isDay }
  }, [settings, data, isDay])
  const visuals = useMemo(
    () => ({
      ...getWeatherVisuals(conditions),
      temperature: conditions?.temperature ?? null,
      isDay,
    }),
    [conditions, isDay]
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
          cloudLevel: visuals.cloudLevel,
        }
        const update = typeof change === 'function' ? change(base) : change
        return {
          cityId,
          settings: {
            ...base,
            ...update,
            cloudLevel:
              update.sky === undefined && update.windSpeed === undefined
                ? base.cloudLevel
                : undefined,
          },
        }
      })
    },
    [cityId, visuals.temperature, visuals.cloudLevel, windSpeed, sky]
  )
  const reset = useCallback(
    () => setState({ cityId, settings: null }),
    [cityId]
  )
  return useMemo(
    () => ({
      visuals,
      sky,
      windSpeed,
      isExploring,
      scene,
      phase,
      conditions,
      adjust,
      reset,
    }),
    [
      visuals,
      sky,
      windSpeed,
      isExploring,
      scene,
      phase,
      conditions,
      adjust,
      reset,
    ]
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
