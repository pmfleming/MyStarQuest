import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EXPLORER_CITY_OPTIONS } from '../../src/features/dayNightExplorer/dayNightExplorerOptions'
import type { WeatherSnapshot } from '../../src/lib/weather/weatherStore'
import type { SolarPhase } from '../../src/lib/solar'

const state = vi.hoisted(() => ({
  cityIndex: 0,
  phase: 'day' as SolarPhase,
  themeId: 'princess',
  selectedDate: new Date(2026, 8, 13),
  weather: null as WeatherSnapshot | null,
  retry: vi.fn(),
  resetToNow: vi.fn(),
}))
vi.mock('../../src/contexts/SelectedDateContext', () => ({
  useSelectedDate: () => ({ selectedDate: state.selectedDate }),
}))
vi.mock('../../src/contexts/ThemeContext', async (original) => {
  const actual =
    await original<typeof import('../../src/contexts/ThemeContext')>()
  return {
    ...actual,
    useTheme: () => ({
      theme: actual.themes[state.themeId as 'princess' | 'teenie'],
    }),
  }
})
vi.mock('../../src/components/TabContent', () => ({
  default: ({
    header,
    children,
  }: {
    header: React.ReactNode
    children: React.ReactNode
  }) => (
    <>
      {header}
      {children}
    </>
  ),
}))
vi.mock('../../src/features/dayNightExplorer/SpinningPlanet', () => ({
  default: () => <div>Learning globe</div>,
}))
vi.mock('../../src/features/dayNightExplorer/Clock', () => ({
  default: () => <div>Learning clock</div>,
}))
vi.mock('../../src/components/SchoolCalendar', () => ({
  default: () => <div>Learning calendar</div>,
}))
vi.mock('../../src/features/dayNightExplorer/useDayNightExplorerModel', () => ({
  default: () => ({
    resetToNow: state.resetToNow,
    weatherCity: EXPLORER_CITY_OPTIONS[state.cityIndex],
    weatherPhase: state.phase,
    planet: {},
    clock: {
      hourAngle: 45,
      minuteAngle: 180,
      hoursLabel: '01',
      minutesLabel: '30',
      ampm: 'PM',
    },
  }),
}))
vi.mock('../../src/hooks/useCurrentWeather', () => ({
  useCurrentWeather: () => ({ ...state.weather, retry: state.retry }),
}))

import TimeExplorerPage from '../../src/pages/TimeExplorerPage'
import { WEATHER_LABELS } from '../../src/lib/weather/weatherConditions'

beforeEach(() => {
  localStorage.clear()
  state.cityIndex = 0
  state.phase = 'day'
  state.themeId = 'princess'
  state.selectedDate = new Date(2026, 8, 13)
  state.retry.mockClear()
  state.resetToNow.mockClear()
  const now = Date.parse('2026-09-13T12:00:00Z')
  state.weather = {
    now,
    loading: false,
    stale: false,
    error: null,
    data: {
      temperature: 16,
      weatherCode: 63,
      isDay: true,
      rain: 3,
      snowfall: 0,
      showers: 0,
      windSpeed: 25,
      high: 20,
      low: 12,
      feelsLike: 15,
      observedAt: now,
      fetchedAt: now,
    },
  }
})

const clickOption = (name: string, count = 1) => {
  const button = screen.getByRole('button', { name })
  for (let i = 0; i < count; i++) fireEvent.click(button)
}
const openWeather = async () => {
  fireEvent.click(screen.getByRole('button', { name: /Show weather:/ }))
  await screen.findByRole('region', { name: /Weather in/ })
}

describe('Time Explorer weather panel', () => {
  it.each([
    ['day', 0],
    ['day', 1],
    ['sunrise', 2],
    ['sunset', 3],
    ['night', 0],
    ['night', 2],
    ['night', 3],
  ] as const)(
    'keeps the dry landscape at 6°C and 5°C during %s with sky code %i',
    async (phase, weatherCode) => {
      state.phase = phase
      state.weather!.data = {
        ...state.weather!.data!,
        temperature: 6,
        weatherCode,
        rain: 0,
        windSpeed: 0,
      }
      render(<TimeExplorerPage />)
      await openWeather()
      const scene = screen.getByRole('img', { name: /outdoors:/ })
      const scenery = () =>
        Array.from(
          scene.querySelectorAll<HTMLImageElement>(
            '.weather-environment, .weather-foreground'
          ),
          (image) => image.src
        )
      const atSix = scenery()
      const coverAtSix = scene.getAttribute('data-cloud-cover')
      clickOption('Decrease temperature')
      expect(scene).toHaveAttribute('data-condition', 'cold')
      expect(scene).toHaveAttribute('data-phase', phase)
      expect(scene).toHaveAttribute('data-cloud-cover', coverAtSix)
      expect(scenery()).toEqual(atSix)
    }
  )

  it.each(['princess', 'teenie'])(
    'fits the four rain jackets to the %s character as the weather changes',
    async (theme) => {
      state.themeId = theme
      state.weather!.data = {
        ...state.weather!.data!,
        temperature: 5,
        windSpeed: 0,
      }
      render(<TimeExplorerPage />)
      await openWeather()
      const jacket = () =>
        document.querySelector('[data-weather-garment^="rain-jacket"]')
      const expectJacket = (file: string) =>
        expect(jacket()).toHaveAttribute(
          'src',
          expect.stringContaining(
            '/' + theme + '/weather/layers/' + file + '.webp'
          )
        )
      expectJacket('rain-jacket-very-cold')
      clickOption('Increase temperature')
      expectJacket('rain-jacket-cold')
      clickOption('Increase temperature', 9)
      expectJacket('rain-jacket')
      clickOption('Increase temperature', 10)
      expectJacket('rain-jacket-hot')
      clickOption('Cycle wind', 2)
      expectJacket('rain-jacket')
    }
  )

  it.each(['princess', 'teenie'])(
    'shows the %s sky illustrations for sun, mist and clear nights',
    async (theme) => {
      state.themeId = theme
      state.weather!.data = {
        ...state.weather!.data!,
        temperature: 11,
        weatherCode: 0,
        rain: 0,
        windSpeed: 0,
      }
      const { rerender } = render(<TimeExplorerPage />)
      await openWeather()
      const scene = screen.getByRole('img', { name: /outdoors:/ })
      const character = scene.querySelector('[data-weather-character]')
      const sky = screen.getByRole('button', { name: 'Cycle precipitation' })
      const expectSymbol = (symbol: string) =>
        expect(sky.querySelector('.weather-sky-symbol')).toHaveAttribute(
          'src',
          expect.stringContaining(
            '/' + theme + '/weather/options/' + symbol + '.webp'
          )
        )
      expectSymbol('sun')
      clickOption('Decrease temperature')
      expectSymbol('sun')
      for (const phase of ['sunrise', 'sunset', 'night'] as const) {
        state.phase = phase
        rerender(<TimeExplorerPage />)
        expect(scene).toHaveAttribute('data-phase', phase)
        expect(scene.querySelector('[data-weather-character]')).toBe(character)
      }
      expectSymbol('moon')
      fireEvent.click(sky)
      expectSymbol('mist')
    }
  )

  it('reaches every scene using the clock and weather controls', async () => {
    state.weather!.data = {
      ...state.weather!.data!,
      temperature: 17,
      windSpeed: 0,
      rain: 0,
      weatherCode: 0,
    }
    const { rerender } = render(<TimeExplorerPage />)
    await openWeather()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    const scene = screen.getByRole('img', { name: /Princess outdoors:/ })
    const seen = new Set<string>()
    const visit = (
      expected: keyof typeof WEATHER_LABELS,
      button: string,
      taps = 1
    ) => {
      clickOption(button, taps)
      expect(scene).toHaveAttribute('data-condition', expected)
      seen.add(expected)
    }
    const sky = 'Cycle precipitation',
      wind = 'Cycle wind'
    visit('sunny', 'Increase temperature')
    visit('fog', sky)
    visit('partly-cloudy', sky)
    visit('overcast', wind)
    visit('drizzle', sky)
    visit('rain', sky)
    visit('heavy-rain', sky)
    visit('thunderstorm', wind, 2)
    visit('hail', 'Decrease temperature', 4)
    visit('windy', sky)
    visit('sunny', wind)
    state.phase = 'night'
    rerender(<TimeExplorerPage />)
    visit('clear-night', 'Decrease temperature', 6)
    visit('partly-cloudy-night', sky, 2)
    visit('drizzle', sky)
    visit('freezing-rain', 'Decrease temperature', 8)
    visit('sleet', 'Increase temperature')
    visit('snow', 'Decrease temperature', 5)
    visit('heavy-snow', sky, 2)
    visit('cold', sky)
    visit('hot', 'Increase temperature', 32)
    expect(scene.querySelector('.weather-environment')).toHaveAttribute(
      'src',
      expect.stringContaining('/landscapes/night.webp')
    )
    expect([...seen].sort()).toEqual(
      Object.keys(WEATHER_LABELS)
        .filter((key) => key !== 'unavailable')
        .sort()
    )
    state.phase = 'day'
    rerender(<TimeExplorerPage />)
    clickOption('Reset all to now')
    expect(scene).toHaveAttribute('data-condition', 'sunny')
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('17°C')
  })

  it('adapts precipitation to temperature, preserves intensity and wind, and resets to live weather', async () => {
    const { rerender } = render(<TimeExplorerPage />)
    await openWeather()
    const baseCharacter = screen
      .getByRole('img', { name: /Princess outdoors:/ })
      .querySelector('[data-weather-character]')
    const weatherButton = screen.getByRole('button', { name: /Show weather:/ })
    expect(weatherButton).toHaveTextContent('🌧️')
    expect(weatherButton).toHaveAccessibleDescription('Current weather: Rain')
    expect(screen.getByLabelText('Precipitation value')).toHaveTextContent(
      'Moderate rain'
    )
    clickOption('Decrease temperature', 14)
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('2°C')
    expect(screen.getByLabelText('Precipitation value')).toHaveTextContent(
      'Moderate sleet'
    )
    clickOption('Decrease temperature')
    expect(screen.getByLabelText('Precipitation value')).toHaveTextContent(
      'Moderate sleet'
    )
    clickOption('Decrease temperature')
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('0°C')
    expect(screen.getByLabelText('Precipitation value')).toHaveTextContent(
      'Moderate snow'
    )
    clickOption('Increase temperature', 3)
    expect(screen.getByLabelText('Precipitation value')).toHaveTextContent(
      'Moderate rain'
    )
    clickOption('Decrease temperature', 8)
    // The header keeps showing actual weather while the panel explores a draft.
    expect(weatherButton).toHaveTextContent('🌧️')
    clickOption('Cycle wind')
    clickOption('Cycle precipitation')
    const princess = screen.getByRole('img', {
      name: /Princess outdoors: Your weather/,
    })
    expect(princess.querySelector('[data-weather-character]')).toBe(
      baseCharacter
    )
    expect(princess).toHaveAccessibleName(/insulated snowsuit/)
    expect(
      princess.querySelector('[data-weather-garment="snowsuit"]')
    ).toBeInTheDocument()
    expect(
      princess.querySelector('[data-weather-garment="rain-jacket"]')
    ).not.toBeInTheDocument()
    expect(princess.querySelector('[data-weather-character]')).toHaveAttribute(
      'src',
      expect.stringContaining('/princess/weather/layers/base.webp')
    )
    expect(
      princess.querySelector('[data-weather-precipitation="snow"]')
    ).toHaveAttribute('data-level', '3')
    expect(
      princess.querySelector('[data-weather-wind="3"]')
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Strong wind' })).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Strong wind' }).querySelector('img')
    ).toHaveAttribute(
      'src',
      expect.stringContaining('/weather/controls/wind-strong.webp')
    )
    expect(screen.getByRole('img', { name: 'Heavy snow' })).toBeInTheDocument()
    expect(state.weather!.data!.temperature).toBe(16)
    state.weather = {
      ...state.weather!,
      data: { ...state.weather!.data!, temperature: 22 },
    }
    state.themeId = 'teenie'
    state.selectedDate = new Date(2026, 11, 13)
    rerender(<TimeExplorerPage />)
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('-5°C')
    const heartsping = screen.getByRole('img', {
      name: /Heartsping outdoors: Your weather/,
    })
    expect(heartsping).toHaveAccessibleName(/insulated snowsuit/)
    expect(
      heartsping.querySelector('[data-weather-character]')
    ).toHaveAttribute(
      'src',
      expect.stringContaining('/teenie/weather/layers/base.webp')
    )
    expect(screen.getByRole('img', { name: 'Strong wind' })).toHaveAttribute(
      'data-option-theme',
      'teenie'
    )
    expect(screen.getByRole('img', { name: 'Heavy snow' })).toHaveAttribute(
      'data-option-theme',
      'teenie'
    )
    expect(
      screen.getByRole('img', { name: 'Strong wind' }).querySelector('img')
    ).toHaveAttribute(
      'src',
      expect.stringContaining('/weather/controls/wind-strong.webp')
    )
    expect(
      screen
        .getByRole('img', { name: 'Heavy snow' })
        .querySelectorAll('image')[1]
    ).toHaveAttribute(
      'href',
      expect.stringContaining('/weather/controls/snowflake.webp')
    )
    fireEvent.click(screen.getByRole('button', { name: /Show weather:/ }))
    clickOption('Show calendar')
    await openWeather()
    expect(screen.getByLabelText('Wind value')).toHaveTextContent('45 km/h')
    expect(
      within(screen.getByRole('region', { name: /Weather in/ })).queryByRole(
        'button',
        { name: /Reset/ }
      )
    ).not.toBeInTheDocument()
    clickOption('Reset all to now')
    expect(state.resetToNow).toHaveBeenCalledOnce()
    expect(state.retry).toHaveBeenCalledOnce()
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('22°C')
    expect(screen.getByLabelText('Wind value')).toHaveTextContent('25 km/h')
    expect(screen.getByLabelText('Precipitation value')).toHaveTextContent(
      'Moderate rain'
    )
    expect(
      screen.getByRole('img', { name: /Heartsping outdoors:/ })
    ).toHaveAccessibleName(/waterproof rain jacket/)
  })

  it.each([
    {
      start: 44,
      direction: 'Increase',
      end: 45,
      layers: ['sundress', 'visor', 'water-bottle'],
    },
    { start: -19, direction: 'Decrease', end: -20, layers: ['snowsuit'] },
  ])(
    'dresses for the $end°C end of the temperature control',
    async ({ start, direction, end, layers }) => {
      state.weather!.data = {
        ...state.weather!.data!,
        temperature: start,
        weatherCode: 0,
        rain: 0,
        windSpeed: 45,
      }
      render(<TimeExplorerPage />)
      await openWeather()
      clickOption(`${direction} temperature`)
      expect(screen.getByLabelText('Temperature value')).toHaveTextContent(
        `${end}°C`
      )
      const scene = screen.getByRole('img', { name: /Princess outdoors:/ })
      const garments = () =>
        Array.from(scene.querySelectorAll('[data-weather-garment]'), (image) =>
          image.getAttribute('data-weather-garment')
        )
      expect(garments()).toEqual(layers)
      clickOption('Cycle precipitation', 3)
      expect(garments()).toEqual(
        end > 0 ? ['sundress', 'rain-jacket-hot', 'water-bottle'] : ['snowsuit']
      )
    }
  )

  it('initializes on arrival of live data and clears exploration on city changes', async () => {
    const response = state.weather!.data
    state.weather = { ...state.weather!, data: null, loading: true }
    const { rerender } = render(<TimeExplorerPage />)
    await openWeather()
    expect(
      screen.getByRole('button', { name: /Show weather:/ })
    ).toHaveTextContent('❔')
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('—')
    state.weather = { ...state.weather!, data: response, loading: false }
    rerender(<TimeExplorerPage />)
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('16°C')
    expect(
      screen.getByRole('button', { name: /Show weather:/ })
    ).toHaveTextContent('🌧️')
    clickOption('Increase temperature')
    state.cityIndex = 1
    rerender(<TimeExplorerPage />)
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('16°C')
    expect(
      screen.getByRole('region', { name: 'Weather in Dublin' })
    ).toBeInTheDocument()
    state.cityIndex = 0
    rerender(<TimeExplorerPage />)
    expect(screen.getByLabelText('Temperature value')).toHaveTextContent('16°C')
    expect(
      screen.getByRole('button', { name: 'Reset all to now' })
    ).toBeVisible()

    // Exploration started while the next city's data is loading wins over its response.
    state.cityIndex = 1
    state.weather = { ...state.weather!, data: null, loading: true }
    rerender(<TimeExplorerPage />)
    clickOption('Cycle precipitation', 5)
    state.weather = { ...state.weather!, data: response, loading: false }
    rerender(<TimeExplorerPage />)
    expect(screen.getByLabelText('Precipitation value')).toHaveTextContent(
      'Heavy rain'
    )
    clickOption('Cycle precipitation')
    expect(
      screen
        .getByRole('img', { name: /Your weather/ })
        .querySelector('[data-weather-precipitation]')
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /Your weather/ })
    ).toHaveAccessibleName(/knitted cardigan/)
  })
})
