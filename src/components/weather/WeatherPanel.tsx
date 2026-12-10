import { AsyncButton } from '../ui/AsyncButton'
import { memo } from 'react'
import type { Theme } from '../../contexts/ThemeContext'
import type { WeatherCity } from '../../lib/weather/weatherData'
import type { WeatherSnapshot } from '../../lib/weather/weatherStore'
import { getWeatherDescription } from '../../lib/weather/weatherConditions'
import {
  getExplorationDescription,
  type WeatherExploration,
} from '../../hooks/useWeatherExploration'
import WeatherControls from './WeatherControls'
import { WeatherScene } from './WeatherScene'

type Props = {
  theme: Theme
  city: WeatherCity
  weather: WeatherSnapshot
  exploration: WeatherExploration
  onRetry: () => void | Promise<void>
}

function weatherDescription(exploration: WeatherExploration, loading: boolean) {
  if (exploration.isExploring)
    return `Your weather: ${getExplorationDescription(exploration)}`
  if (exploration.conditions)
    return getWeatherDescription(exploration.conditions)
  return loading ? 'Finding today’s weather…' : 'Weather unavailable'
}

function weatherStatus(
  exploration: WeatherExploration,
  { data, loading, error, stale }: WeatherSnapshot
) {
  if (exploration.isExploring) return 'Your weather'
  if (loading) return 'Loading weather…'
  if (!error && !stale) return 'Current weather'
  return data ? 'Last available weather' : 'Weather unavailable'
}

export default memo(function WeatherPanel({
  theme,
  city,
  weather,
  exploration,
  onRetry,
}: Props) {
  const { data, loading, error } = weather
  const description = weatherDescription(exploration, loading)
  return (
    <section
      className="weather-panel"
      aria-label={`Weather in ${city.label}`}
      style={{
        borderColor: theme.colors.accent,
        background: theme.colors.surface,
        color: theme.colors.text,
        fontFamily: theme.fonts.body,
        accentColor: theme.colors.primary,
      }}
    >
      <WeatherScene
        themeId={theme.id}
        scene={exploration.scene}
        phase={exploration.phase}
        visuals={exploration.visuals}
        label={`${theme.id === 'princess' ? 'Princess' : 'Heartsping'} outdoors: ${description}`}
      />
      <WeatherControls exploration={exploration} />
      <span className="sr-only" role="status">
        {weatherStatus(exploration, weather)}
      </span>
      {(error || (!loading && !data)) && (
        <AsyncButton
          type="button"
          className="weather-panel-retry"
          style={{
            color: theme.colors.primary,
            background: theme.colors.surface,
          }}
          onClick={onRetry}
        >
          Try again
        </AsyncButton>
      )}
    </section>
  )
})
