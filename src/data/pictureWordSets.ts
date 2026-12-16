import countryIcon from '../assets/animal-locations/europe.webp'
import insectIcon from '../assets/animals/butterfly.webp'
import princessIcon from '../assets/spelling/first-words-princess.webp'
import teenieIcon from '../assets/spelling/first-words-teenie.webp'
import { ANIMAL_ASSETS, ANIMAL_ASSET_BY_NAME } from './animalAssets'
import { createAssetCatalog, createAssetResolver } from './assetCatalog'
import countries from './countries.json'
import insects from './insectProfiles.json'
import type { ThemeId } from './themeIds'

const teenieWords = createAssetCatalog(
  import.meta.glob<string>('../assets/spelling/first-words/teenie/*.webp', {
    eager: true,
    import: 'default',
  })
).assets
const princessWord = createAssetResolver(
  import.meta.glob<string>('../assets/spelling/first-words/princess/*.webp', {
    eager: true,
    import: 'default',
  }),
  '../assets/spelling/first-words/princess/',
  'Missing princess word picture',
  '.webp'
)

// Draw a word just once, then resolve its picture for the active theme.
const princessPictures = new Map(
  teenieWords.map(({ name, image }) => [image, princessWord(name)])
)

export const getPictureWordImage = (image: string, theme: ThemeId) =>
  theme === 'princess' ? (princessPictures.get(image) ?? image) : image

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
  firstWords: teenieWords,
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

export const getSharedPictureOptions = (theme: ThemeId) =>
  [
    { value: 'countries', label: 'Countries', icon: countryIcon },
    { value: 'insects', label: 'Insects', icon: insectIcon },
    {
      value: 'firstWords',
      label: 'First words',
      icon: theme === 'princess' ? princessIcon : teenieIcon,
    },
  ] as const
