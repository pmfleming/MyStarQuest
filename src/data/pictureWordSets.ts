import countryIcon from '../assets/animal-locations/europe.webp'
import insectIcon from '../assets/animals/butterfly.webp'
import { ANIMAL_ASSETS, ANIMAL_ASSET_BY_NAME } from './animalAssets'
import { createAssetCatalog, createAssetResolver } from './assetCatalog'
import countries from './countries.json'
import insects from './insectProfiles.json'

const flags = import.meta.glob<string>('../assets/countries/flags/*.webp', {
  eager: true,
  import: 'default',
})
const flagFor = createAssetResolver(
  flags,
  '../assets/countries/flags/',
  'Missing flag',
  '.webp'
)

const portraits = createAssetCatalog(
  import.meta.glob<string>('../assets/insects/portraits/*.webp', {
    eager: true,
    import: 'default',
  })
).byName

export const PICTURE_WORD_SETS = {
  animals: ANIMAL_ASSETS,
  countries: countries.map(({ name, code }) => ({
    name,
    image: flagFor(code),
  })),
  insects: insects
    .filter(({ name }) => name !== 'tarantula' && !name.endsWith('-spider'))
    .map(({ name, existing }) => {
      const image = existing
        ? ANIMAL_ASSET_BY_NAME.get(existing)
        : portraits.get(name)
      if (!image) throw new Error(`Missing insect portrait: ${name}`)
      return { name: name.replaceAll('-', ' '), image }
    }),
}

export const COUNTRY_AND_INSECT_OPTIONS = [
  { value: 'countries', label: 'Countries', icon: countryIcon },
  { value: 'insects', label: 'Insects', icon: insectIcon },
] as const
