import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import AnimalTester from '../../src/components/AnimalTester'
import { themes } from '../../src/contexts/ThemeContext'
import countries from '../../src/data/creatureCollections/countries'

vi.mock('../../src/lib/shuffle', () => ({
  shuffle: <T,>(values: T[]) => [...values],
}))

it('supplies four illustrated clues and a locator for every country', () => {
  expect(new Set(countries.catalog.map((c) => c.name)).size).toBe(60)
  for (const country of countries.catalog) {
    expect(country.kind).toBe('country')
    if (country.kind !== 'country') throw new Error('Expected country')
    expect(country.locationImage).toBeTruthy()
    expect(country.continentImage).toBeTruthy()
    const facts = countries.getTeachingFacts(country, 'princess')
    expect(facts.map((fact) => fact.label)).toEqual([
      'OUTLINE',
      'SIZE',
      'CAPITAL',
      'FLAG',
    ])
    expect(facts.every((fact) => Boolean(fact.illustration))).toBe(true)
    const comparisons = facts.find(
      (fact) => fact.label === 'SIZE'
    )!.comparisons!
    expect(
      comparisons.map((item) => item.illustration.split('#').pop())
    ).toEqual(['nl', 'ie', 'tw'])
    for (const { word } of comparisons) {
      expect(word).toMatch(/^(?:1 time|\d+(?:\.\d+)? times)$/)
      expect(parseFloat(word)).toBeGreaterThan(0)
    }
    if (['Netherlands', 'Ireland', 'Taiwan'].includes(country.name)) {
      expect(comparisons.filter((item) => item.word === '1 time')).toHaveLength(
        1
      )
    }
  }
})

it.each([
  ['United Kingdom', 'London'],
  ['England', 'London'],
  ['Scotland', 'Edinburgh'],
  ['Wales', 'Cardiff'],
  ['Northern Ireland', 'Belfast'],
])(
  'includes %s as a separate country with its capital, %s',
  (name, capital) => {
    const country = countries.catalog.find((entry) => entry.name === name)
    if (country?.kind !== 'country') throw new Error(`Missing country: ${name}`)
    expect(country.facts.find((clue) => clue.label === 'CAPITAL')?.word).toBe(
      `My capital is ${capital}`
    )
  }
)

it.each(['Learn', '1 Player', '2 Players'])(
  'plays Countries through the collection picker in %s',
  async (mode) => {
    const props = {
      theme: themes.princess,
      totalProblems: 1,
      starReward: 1,
      isRunning: false,
      onAdjustProblems: vi.fn(),
      onStarsChange: vi.fn(),
      onComplete: vi.fn(),
      onExit: vi.fn(),
    }
    const view = render(<AnimalTester {...props} />)
    await act(async () => {
      fireEvent.click(screen.getByRole('radio', { name: 'Countries' }))
    })
    fireEvent.click(screen.getByRole('radio', { name: mode }))
    view.rerender(<AnimalTester {...props} isRunning />)
    const sizeTile = () => screen.getByRole('button', { name: /^SIZE:/ })
    const cycleSize = () => {
      for (const reference of ['nl', 'ie', 'tw']) {
        const tile = sizeTile()
        expect(tile.querySelector('img')?.getAttribute('src')).toMatch(
          new RegExp('#' + reference + '$')
        )
        fireEvent.click(tile)
      }
      expect(sizeTile().querySelector('img')?.getAttribute('src')).toMatch(
        /#nl$/
      )
    }
    if (mode === 'Learn') {
      cycleSize()
      fireEvent.click(sizeTile())
      fireEvent.doubleClick(sizeTile())
      expect(sizeTile()).toHaveAttribute('aria-expanded', 'true')
      expect(sizeTile().querySelector('img')?.getAttribute('src')).toMatch(
        /#ie$/
      )
      fireEvent.keyDown(sizeTile(), { key: 'Escape' })
      expect(
        screen.getByAltText('Albania highlighted on the map of Europe')
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'CAPITAL: My capital is Tirana' })
      ).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Next country' }))
      expect(
        screen.getByAltText('Andorra highlighted on the map of Europe')
      ).toBeInTheDocument()
      expect(sizeTile().querySelector('img')?.getAttribute('src')).toMatch(
        /#ie$/
      )
      return
    }
    const next = () =>
      fireEvent.click(screen.getByRole('button', { name: 'Next clue' }))
    expect(
      screen.queryByAltText(/highlighted on the map of/)
    ).not.toBeInTheDocument()
    if (mode === '2 Players') {
      expect(screen.getByAltText('Albania')).toBeInTheDocument()
      next()
    } else {
      const choices = within(
        screen.getByLabelText('Country choices')
      ).getAllByRole('button')
      expect(choices).toHaveLength(3)
      expect(
        choices.every((button) => button.querySelector('img') === null)
      ).toBe(true)
    }
    expect(
      screen.getByRole('button', { name: /^OUTLINE:/ })
    ).toBeInTheDocument()
    for (const label of ['SIZE:', 'CAPITAL:', 'FLAG:']) {
      next()
      expect(
        screen.getByRole('button', { name: new RegExp('^' + label) })
      ).toBeInTheDocument()
      if (label === 'SIZE:') cycleSize()
    }
    if (mode === '2 Players') {
      fireEvent.click(screen.getByRole('button', { name: 'Show answer' }))
      expect(screen.getByAltText('Albania')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Finish game' }))
      expect(props.onExit).toHaveBeenCalledOnce()
    } else {
      expect(screen.getByRole('button', { name: 'Next clue' })).toBeDisabled()
      fireEvent.click(screen.getByRole('button', { name: 'Albania' }))
      await waitFor(() => expect(props.onComplete).toHaveBeenCalledOnce(), {
        timeout: 2000,
      })
    }
  }
)
