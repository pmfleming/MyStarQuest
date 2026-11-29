import { memo, useId, type CSSProperties } from 'react'
import type { ThemeId } from '../../ui/themeOptions'
import {
  getWeatherLayer,
  getWeatherScenery,
  windsocks,
} from '../../ui/weatherAssets'
import {
  getWeatherOutfit,
  type WeatherVisuals,
} from '../../lib/weather/weatherVisuals'
import type { WeatherScene as SceneName } from '../../lib/weather/weatherConditions'
import './weather.css'
import { RainDrop, WindRibbon } from './WeatherMagic'

import cloud from '../../assets/weather/controls/cloud.webp'

function Precipitation({
  visuals,
  front,
  themeId,
}: {
  visuals: WeatherVisuals
  front: boolean
  themeId: ThemeId
}) {
  const count = [0, 20, 44, 80][visuals.precipitationLevel] ?? 0
  if (!count || visuals.precipitation === 'none') return null
  const particles = Array.from({ length: count }, (_, index) => {
    if ((index % 2 === 0) !== front) return null
    const x = ((index * 97 + 17) % 420) - 10
    const y = ((index * 71 + 29) % 500) - 70
    const kind =
      visuals.precipitation === 'sleet'
        ? index % 3 === 0
          ? 'snow'
          : 'rain'
        : visuals.precipitation
    const drift = visuals.windLevel * 8
    const style: CSSProperties &
      Record<'--fall-delay' | '--wind-drift', string> = {
      '--fall-delay': `${-(index % 11) / 5}s`,
      '--wind-drift': `${drift}px`,
    }
    return (
      <g
        key={index}
        className={`weather-particle weather-particle--${kind}`}
        style={style}
      >
        {kind === 'snow' ? (
          <path
            d={`M${x - 4} ${y}h8M${x} ${y - 4}v8M${x - 3} ${y - 3}l6 6M${x - 3} ${y + 3}l6-6`}
            stroke="white"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ) : kind === 'hail' ? (
          <circle
            cx={x}
            cy={y}
            r={3 + (index % 2)}
            fill="#edf9ff"
            stroke="#a9cadf"
          />
        ) : (
          <g
            transform={`translate(${x} ${y}) rotate(${-12 - drift}) scale(.8)`}
          >
            <RainDrop
              themeId={themeId}
              frozen={kind === 'freezing-rain'}
              sparkle={index % 8 === 0}
            />
          </g>
        )}
      </g>
    )
  })
  return (
    <svg
      className="weather-layer weather-precipitation"
      viewBox="0 0 400 400"
      aria-hidden="true"
      data-weather-precipitation={visuals.precipitation}
      data-level={visuals.precipitationLevel}
    >
      {particles}
    </svg>
  )
}

function ConditionsLayer({
  visuals,
  scene,
}: {
  visuals: WeatherVisuals
  scene: SceneName
}) {
  const skyId = useId()
  if (!visuals.available) return null
  return (
    <svg className="weather-layer" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id={`${skyId}-sun`} cx=".36" cy=".3" r=".74">
          <stop stopColor="#fffbd3" />
          <stop offset=".58" stopColor="#ffe984" />
          <stop offset="1" stopColor="#ffc856" />
        </radialGradient>
      </defs>
      {(scene === 'sunny' || scene === 'partly-cloudy') && (
        <g
          fill="#ffe26d"
          stroke="#ffd044"
          strokeWidth="4"
          strokeLinecap="round"
        >
          {Array.from({ length: 8 }, (_, index) => (
            <path
              key={index}
              d="M78 27V17"
              transform={`rotate(${index * 45} 78 65)`}
            />
          ))}
          <circle cx="78" cy="65" r="27" fill={`url(#${skyId}-sun)`} />
        </g>
      )}
      {(scene === 'partly-cloudy' || scene === 'partly-cloudy-night') && (
        <g
          style={{
            filter: visuals.isDay ? undefined : 'brightness(.48) saturate(.7)',
          }}
        >
          <image href={cloud} x="38" y="45" width="152" height="81" />
          <image href={cloud} x="229" y="25" width="128" height="68" />
        </g>
      )}
      {visuals.thunder && (
        <path
          d="M307 105l-26 39h18l-20 41 46-53h-20l22-27Z"
          fill="#ffe885"
          stroke="#fff5c9"
          strokeWidth="2"
        />
      )}
    </svg>
  )
}

type WeatherSceneProps = {
  themeId: ThemeId
  scene: SceneName
  visuals: WeatherVisuals
  label: string
  decorative?: boolean
  compact?: boolean
}

export const WeatherScene = memo(function WeatherScene({
  themeId,
  scene,
  visuals,
  label,
  decorative = false,
  compact = false,
}: WeatherSceneProps) {
  const windDuration = 8 - visuals.windLevel * 1.5
  const windGustCount = visuals.windLevel * 2
  const outfit = getWeatherOutfit(visuals)
  const scenery = getWeatherScenery(themeId, scene)
  const nightLandscape = scene.endsWith('night')
  const dark = visuals.isDay || nightLandscape ? 0 : 0.48
  return (
    <div
      className="weather-scene"
      data-compact={compact}
      data-available={visuals.available}
      data-condition={scene}
      data-outfit-band={outfit.band}
      data-outfit-waterproof={outfit.waterproof}
      role={decorative ? undefined : 'img'}
      aria-label={
        decorative
          ? undefined
          : `${label}${visuals.available ? `. Wearing ${outfit.description}.` : ''}`
      }
      aria-hidden={decorative || undefined}
    >
      <img
        className="weather-layer weather-environment"
        src={scenery.background}
        alt=""
        decoding="async"
      />
      <div
        className="weather-layer"
        style={{ background: `rgba(14, 25, 62, ${dark})` }}
      />
      <ConditionsLayer visuals={visuals} scene={scene} />
      <Precipitation visuals={visuals} front={false} themeId={themeId} />
      {!compact && visuals.available && (
        <img
          className="weather-scene-windsock"
          src={windsocks[visuals.windLevel]}
          alt=""
        />
      )}
      <div
        className="weather-character-space"
        style={{ filter: visuals.isDay ? undefined : 'brightness(.78)' }}
      >
        <img
          className="weather-character"
          data-weather-character
          src={getWeatherLayer(themeId, 'base')}
          alt=""
        />
        {outfit.layers.map((layer) => (
          <img
            key={layer}
            className="weather-character"
            data-weather-garment={layer}
            src={getWeatherLayer(themeId, layer)}
            alt=""
          />
        ))}
      </div>
      <img
        className="weather-layer weather-foreground"
        src={scenery.foreground}
        alt=""
        style={{ filter: dark ? `brightness(${1 - dark})` : undefined }}
      />
      <Precipitation visuals={visuals} front themeId={themeId} />
      {visuals.windLevel > 0 && (
        <svg
          className="weather-layer weather-wind"
          viewBox="0 0 400 400"
          data-weather-wind={visuals.windLevel}
          aria-hidden="true"
        >
          {Array.from({ length: windGustCount }, (_, i) => (
            <g
              key={i}
              transform={`translate(0 ${12 + (i * 340) / (windGustCount - 1)})`}
            >
              <g
                className="weather-wind-gust"
                style={{
                  animationDuration: `${windDuration}s`,
                  animationDelay: `${(-i * windDuration) / windGustCount}s`,
                  transform: `translateX(${(i % 2) * 245 - 20}px)`,
                }}
              >
                <g transform="scale(1.2)">
                  <WindRibbon themeId={themeId} />
                </g>
              </g>
            </g>
          ))}
        </svg>
      )}
      {visuals.fog && <div className="weather-layer weather-fog" />}
      {!visuals.available && (
        <span className="weather-unknown" aria-hidden="true">
          ?
        </span>
      )}
    </div>
  )
})
