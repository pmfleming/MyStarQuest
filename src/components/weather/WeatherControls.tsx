import { useId, useState, type ReactNode } from 'react'
import type { WeatherExploration } from '../../hooks/useWeatherExploration'
import { formatTemperature } from '../../lib/weather/weatherConditions'
import {
  getWeatherWindLevel,
  type WeatherLevel,
} from '../../lib/weather/weatherVisuals'
import WeatherOptionImage from './WeatherOptionImage'
import { skyStages } from '../../lib/weather/exploredWeather'
import { useTheme } from '../../contexts/ThemeContext'
import TemperatureButton from './TemperatureButton'
import WeatherThermometer from './WeatherThermometer'
import { uiTokens } from '../../tokens'

const nextLevel: Record<WeatherLevel, WeatherLevel> = { 0: 1, 1: 2, 2: 3, 3: 0 }
const precipitationLabels = { 0: 'None', 1: 'Light', 2: 'Moderate', 3: 'Heavy' }
const windOptions = [
  { speed: 0, label: 'Calm' },
  { speed: 10, label: 'Light' },
  { speed: 25, label: 'Moderate' },
  { speed: 45, label: 'Strong' },
] as const

let hasUsedWeatherControls = false

function CycleControl({
  label,
  value,
  onClick,
  children,
}: {
  label: string
  value: string
  onClick: () => void
  children: ReactNode
}) {
  const { theme } = useTheme()
  const id = useId()
  return (
    <div className="weather-cycle-control">
      <button
        type="button"
        className={`weather-tile weather-cycle-button ${theme.buttonStyle}`}
        aria-label={`Cycle ${label.toLowerCase()}`}
        aria-describedby={id}
        onClick={onClick}
      >
        {children}
      </button>
      <output
        id={id}
        className="sr-only"
        aria-label={`${label} value`}
        aria-live="polite"
      >
        {value}
      </output>
    </div>
  )
}

export default function WeatherControls({
  exploration,
}: {
  exploration: WeatherExploration
}) {
  const { visuals, windSpeed, sky, adjust } = exploration
  const { theme } = useTheme()
  const temperatureId = useId()
  const [showHint, setShowHint] = useState(
    () => !hasUsedWeatherControls && !exploration.isExploring
  )
  function dismissHint() {
    hasUsedWeatherControls = true
    setShowHint(false)
  }
  const temperature = visuals.temperature ?? 18
  const windIndex = getWeatherWindLevel(windSpeed ?? 0)
  const dryLabels = {
    clear: visuals.isDay ? 'Sunny skies' : 'Clear skies',
    mist: 'Mist',
    cloudy: 'Clouds',
  }
  const precipitationLabel =
    sky === 'clear' || sky === 'mist' || sky === 'cloudy'
      ? dryLabels[sky]
      : `${precipitationLabels[visuals.precipitationLevel]} ${visuals.precipitation.replace('-', ' ')}`
  function changeTemperature(amount: number) {
    dismissHint()
    adjust((current) => {
      const next = Math.round((current.temperature + amount) * 10) / 10
      return {
        temperature: amount > 0 ? Math.min(45, next) : Math.max(-20, next),
      }
    })
  }
  return (
    <div
      className="weather-controls"
      style={{
        width: uiTokens.controlRowWidth,
        color: theme.colors.text,
        background: theme.colors.bg,
        fontFamily: theme.fonts.heading,
      }}
    >
      <div
        className={`weather-tile weather-temperature-tile ${theme.buttonStyle}`}
        role="group"
        aria-label="Temperature"
      >
        <WeatherThermometer theme={theme} temperature={visuals.temperature} />
        <output
          id={temperatureId}
          className="weather-temperature-value"
          aria-label="Temperature value"
        >
          {formatTemperature(visuals.temperature)}
        </output>
        <TemperatureButton
          warmer
          disabled={temperature >= 45}
          describedBy={temperatureId}
          onStep={() => changeTemperature(1)}
        />
        <TemperatureButton
          warmer={false}
          disabled={temperature <= -20}
          describedBy={temperatureId}
          onStep={() => changeTemperature(-1)}
        />
      </div>
      <CycleControl
        label="Precipitation"
        value={visuals.available ? precipitationLabel : '—'}
        onClick={() => {
          dismissHint()
          adjust({
            sky: skyStages[(skyStages.indexOf(sky) + 1) % skyStages.length],
          })
        }}
      >
        <WeatherOptionImage
          themeId={theme.id}
          kind={visuals.precipitation}
          sky={sky}
          isDay={visuals.isDay}
          level={visuals.precipitationLevel}
          label={
            visuals.available ? precipitationLabel : 'Precipitation unavailable'
          }
          unavailable={!visuals.available}
        />
        {showHint && (
          <span className="weather-tap-hint" aria-hidden="true">
            👆
          </span>
        )}
      </CycleControl>
      <CycleControl
        label="Wind"
        value={windSpeed === null ? '—' : `${windSpeed} km/h`}
        onClick={() => {
          dismissHint()
          adjust({ windSpeed: windOptions[nextLevel[windIndex]].speed })
        }}
      >
        <WeatherOptionImage
          themeId={theme.id}
          kind="wind"
          level={windIndex}
          label={
            windSpeed === null
              ? 'Wind unavailable'
              : `${windOptions[windIndex].label} wind`
          }
          unavailable={windSpeed === null}
        />
      </CycleControl>
    </div>
  )
}
