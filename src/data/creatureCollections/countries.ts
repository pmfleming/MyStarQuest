import roster from '../countries.json'
import amsterdam from '../../assets/cities/amsterdam.svg'
import dublin from '../../assets/cities/dublin.svg'
import taipei from '../../assets/cities/taipei.svg'
import type {
  CountryKnowledge,
  CreatureCollectionData,
  VisualFact,
} from './types'

const pictures = import.meta.glob<string>(
  '../../assets/countries/*/*.{png,svg,webp}',
  {
    eager: true,
    import: 'default',
  }
)
const existingCities: Record<string, string> = {
  nl: amsterdam,
  ie: dublin,
  tw: taipei,
}
const references = ['nl', 'ie', 'tw'].map((code) => {
  const country = roster.find((item) => item.code === code)
  if (!country) throw new Error(`Missing country size reference: ${code}`)
  return country
})
const multiplierFormat = new Intl.NumberFormat('en', {
  maximumSignificantDigits: 2,
})

function sizeFact(area: number, picture: string): VisualFact {
  const comparisons = references.map(({ code, name, areaKm2 }) => {
    const multiplier = multiplierFormat.format(area / areaKm2)
    const word = `${multiplier} ${multiplier === '1' ? 'time' : 'times'}`
    const reference = code === 'nl' ? 'the Netherlands' : name
    const text = `${word} the area of ${reference}`
    return { word, text, illustration: `${picture}#${code}` }
  })
  const first = comparisons[0]!
  return {
    ...fact('SIZE', first.word, first.illustration, first.text),
    wrapCaption: false,
    comparisons,
  }
}

function fact(
  label: string,
  word: string,
  illustration: string,
  text = word
): VisualFact {
  return {
    label,
    word,
    text,
    illustration,
    illustrationFit: 'contain',
    visual: '',
    wrapCaption: true,
    countryClue: true,
  }
}

const catalog: CountryKnowledge[] = roster.map(
  ({
    code,
    name,
    capital,
    capitalImageCode = code,
    areaKm2,
    comparisonAreaKm2 = areaKm2,
    outlineCaption = 'My outline',
    flagDescription,
    flagCaption = 'My flag',
    mapContinent,
  }) => {
    const asset = (folder: string, extension: string, stem = code) => {
      const picture =
        pictures[`../../assets/countries/${folder}/${stem}.${extension}`]
      if (!picture) throw new Error(`Missing ${folder} picture for ${name}`)
      return picture
    }
    const flag = asset('flags', 'png')
    return {
      kind: 'country',
      name,
      capital,
      flagDescription,
      image: flag,
      locationImage: asset('locations', 'webp'),
      mapContinent,
      continentImage: asset('continents', 'webp', mapContinent.toLowerCase()),
      facts: [
        fact('OUTLINE', outlineCaption, asset('outlines', 'svg')),
        sizeFact(comparisonAreaKm2, asset('sizes', 'svg')),
        fact(
          'CAPITAL',
          code === 'ch'
            ? `My federal city is ${capital}`
            : `My capital is ${capital}`,
          existingCities[capitalImageCode] ??
            asset('capitals', 'webp', capitalImageCode)
        ),
        fact('FLAG', flagCaption, flag, flagDescription),
      ],
    }
  }
)

const collection: CreatureCollectionData = {
  catalog,
  getTeachingFacts(country) {
    if (country.kind !== 'country') throw new Error('Expected a country')
    return country.facts
  },
}
export default collection
