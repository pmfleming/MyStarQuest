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
import countries from '../../src/data/creatureCollections/countries'
import { activityProps } from '../helpers/activityProps'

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

async function setupCountries() {
  const props = activityProps({
    onExit: vi.fn(),
  })
  const view = render(<AnimalTester {...props} />)
  await act(async () => {
    fireEvent.click(screen.getByRole('radio', { name: 'Countries' }))
  })
  return {
    props,
    start: () => view.rerender(<AnimalTester {...props} isRunning />),
  }
}

it.each(['Learn', '2 Players'])(
  'plays Countries through the collection picker in %s',
  async (mode) => {
    const { props, start } = await setupCountries()
    fireEvent.click(screen.getByRole('radio', { name: mode }))
    expect(
      screen.queryByRole('radiogroup', { name: 'Country clue' })
    ).toBeNull()
    start()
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
      expect(
        screen.getByRole('button', { name: /^FLAG:/ }).querySelector('canvas')
      ).not.toBeNull()
      expect(sizeTile().querySelector('canvas')).toBeNull()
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
    expect(screen.getByAltText('Albania')).toBeInTheDocument()
    expect(document.querySelector('.animal-portrait canvas')).not.toBeNull()
    next()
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
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }))
    expect(screen.getByAltText('Albania')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Finish game' }))
    expect(props.onExit).toHaveBeenCalledOnce()
  }
)

const radio = (name: string) => screen.getByRole('radio', { name })

it('switches to name answers when a capital clue rules out capital answers', async () => {
  await setupCountries()
  fireEvent.click(radio('1 Player'))
  expect(radio('Show the outline')).toBeChecked()
  expect(radio('Guess by name')).toBeChecked()
  fireEvent.click(radio('Guess by capital'))
  expect(radio('Guess by capital')).toBeChecked()
  fireEvent.click(radio('Show the capital'))
  expect(radio('Guess by capital')).toBeDisabled()
  expect(radio('Guess by name')).toBeChecked()
  fireEvent.click(radio('Show the outline'))
  expect(radio('Guess by capital')).toBeEnabled()
})

it.each([
  ['outline', 'name'],
  ['outline', 'flag'],
  ['outline', 'capital'],
  ['capital', 'name'],
  ['capital', 'flag'],
])(
  'plays a solo round showing the %s and guessing by %s',
  async (clue, answer) => {
    const { props, start } = await setupCountries()
    fireEvent.click(radio('1 Player'))
    fireEvent.click(radio(`Show the ${clue}`))
    fireEvent.click(radio(`Guess by ${answer}`))
    start()
    expect(
      screen.getByRole('button', {
        name:
          clue === 'outline' ? /^OUTLINE:/ : 'CAPITAL: My capital is Tirana',
      })
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next clue' })).toBeNull()
    const choices = within(screen.getByLabelText('Country choices'))
    const buttons = choices.getAllByRole('button')
    expect(buttons).toHaveLength(3)
    const country = countries.catalog[0]!
    if (country.kind !== 'country') throw new Error('Expected Albania')
    let correct
    if (answer === 'flag') {
      correct = choices.getByRole('button', { name: country.flagDescription })
      expect(correct.querySelector('img')).toHaveAttribute('src', country.image)
      expect(buttons.every((button) => button.querySelector('canvas'))).toBe(
        true
      )
      expect(buttons.every((button) => button.textContent === '')).toBe(true)
    } else {
      correct = choices.getByRole('button', {
        name: answer === 'capital' ? 'Tirana' : 'Albania',
      })
      expect(buttons.every((button) => !button.querySelector('img'))).toBe(true)
    }
    fireEvent.click(correct)
    await waitFor(() => expect(props.onComplete).toHaveBeenCalledOnce(), {
      timeout: 2000,
    })
  }
)
