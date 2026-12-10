import type {
  PrecipitationKind,
  WeatherLevel,
} from '../../lib/weather/weatherVisuals'
import type { ThemeId } from '../../ui/themeOptions'
import type { SkyStage } from '../../lib/weather/exploredWeather'
import {
  getSkyControlImage,
  precipitationArt,
  windsocks,
} from '../../ui/weatherAssets'
const { cloud, raindrop, snowflake, hailstone } = precipitationArt

// Leave clear space between the silhouettes, even on the smallest button.
const showers = [
  [],
  [
    [39, 58],
    [62, 76],
  ],
  [
    [27, 53],
    [51, 55],
    [74, 53],
    [36, 77],
    [63, 79],
  ],
  [
    [18, 51],
    [39, 51],
    [61, 51],
    [82, 51],
    [27, 68],
    [49, 68],
    [72, 68],
    [15, 85],
    [38, 85],
    [60, 85],
    [82, 85],
  ],
] as const

function PrecipitationArt({
  kind,
  level,
}: {
  kind: PrecipitationKind
  level: WeatherLevel
}) {
  return (
    <svg
      className="weather-option-effects"
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <image
        href={cloud}
        x="8"
        y={level === 0 ? 20 : 5}
        width="84"
        height="43"
        style={{ filter: `brightness(${1 - 0.09 * level})` }}
      />
      {kind !== 'none' &&
        showers[level].map(([x, y], i) => {
          const frozen = kind === 'snow' || (kind === 'sleet' && i % 2 === 0)
          const particle = frozen
            ? snowflake
            : kind === 'hail'
              ? hailstone
              : raindrop
          return (
            <image
              key={i}
              href={particle}
              x={x - 8}
              y={y - 8}
              width="16"
              height="16"
            />
          )
        })}
      {kind === 'freezing-rain' && (
        <image href={snowflake} x="70" y="71" width="26" height="26" />
      )}
    </svg>
  )
}

export default function WeatherOptionImage({
  themeId,
  kind,
  level,
  label,
  sky,
  isDay = true,
  unavailable = false,
}: {
  themeId: ThemeId
  kind: PrecipitationKind | 'wind'
  level: WeatherLevel
  label: string
  sky?: SkyStage
  isDay?: boolean
  unavailable?: boolean
}) {
  return (
    <span
      className="weather-option-image"
      role="img"
      aria-label={label}
      data-option-theme={themeId}
    >
      {kind === 'wind' ? (
        <img
          decoding="async"
          className="weather-option-effects"
          src={windsocks[level]}
          alt=""
        />
      ) : sky === 'clear' || sky === 'mist' ? (
        <img
          decoding="async"
          className="weather-sky-symbol"
          src={getSkyControlImage(
            themeId,
            sky === 'mist' ? 'mist' : isDay ? 'sun' : 'moon'
          )}
          alt=""
        />
      ) : (
        <PrecipitationArt kind={kind} level={level} />
      )}
      {unavailable && (
        <span className="weather-option-unknown" aria-hidden="true">
          ?
        </span>
      )}
    </span>
  )
}
