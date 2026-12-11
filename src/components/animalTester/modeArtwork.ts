import countryGlobe from '../../assets/animal-locations/europe.webp'
import princessSolo from '../../assets/country-mode-icons/princess/one-player.webp'
import princessTogether from '../../assets/country-mode-icons/princess/two-players.webp'
import teenieCountrySolo from '../../assets/country-mode-icons/teenie/one-player.webp'
import teenieCountryTogether from '../../assets/country-mode-icons/teenie/two-players.webp'
import princessOutline from '../../assets/country-mode-icons/princess/outline.webp'
import princessCapital from '../../assets/country-mode-icons/princess/capital.webp'
import princessName from '../../assets/country-mode-icons/princess/name.webp'
import princessFlag from '../../assets/country-mode-icons/princess/flag.webp'
import teenieOutline from '../../assets/country-mode-icons/teenie/outline.webp'
import teenieCapital from '../../assets/country-mode-icons/teenie/capital.webp'
import teenieName from '../../assets/country-mode-icons/teenie/name.webp'
import teenieFlag from '../../assets/country-mode-icons/teenie/flag.webp'
import animalLearn from '../../assets/animal-mode-icons/learn.webp'
import animalSolo from '../../assets/animal-mode-icons/one-player.webp'
import animalTogether from '../../assets/animal-mode-icons/two-players.webp'
import dinosaurLearn from '../../assets/creature-mode-icons/dinosaurs/learn.webp'
import dinosaurSolo from '../../assets/creature-mode-icons/dinosaurs/one-player.webp'
import dinosaurTogether from '../../assets/creature-mode-icons/dinosaurs/two-players.webp'
import insectLearn from '../../assets/creature-mode-icons/insects/learn.webp'
import insectSolo from '../../assets/creature-mode-icons/insects/one-player.webp'
import insectTogether from '../../assets/creature-mode-icons/insects/two-players.webp'
import teenieLearn from '../../assets/themes/teenie/schooltime.webp'
import teenieSolo from '../../assets/creature-mode-icons/teeniepings/one-player.webp'
import teenieTogether from '../../assets/creature-mode-icons/teeniepings/two-players.webp'
import type {
  CatalogAnimal,
  CreatureCollection,
} from '../../data/creatureCollections/types'
import dinosaurImage from '../../assets/dinosaurs/cartoon/tyrannosaurus.webp'
import insectImage from '../../assets/animals/butterfly.webp'
import animalImage from '../../assets/animals/lion.webp'
import teenieImage from '../../assets/teenie/heart.webp'
import puniruneImage from '../../assets/punirunes/Airun.webp'
import puniruneLearn from '../../assets/punirunes/Pikarun.webp'
import puniruneTogether from '../../assets/punirunes/Ranrun.webp'
import type { AnimalMode } from './useAnimalSession'

export const COUNTRY_OPTION_IMAGES = {
  princess: {
    modes: {
      learn: countryGlobe,
      solo: princessSolo,
      together: princessTogether,
    },
    outline: princessOutline,
    capital: princessCapital,
    name: princessName,
    flag: princessFlag,
  },
  teenie: {
    modes: {
      learn: countryGlobe,
      solo: teenieCountrySolo,
      together: teenieCountryTogether,
    },
    outline: teenieOutline,
    capital: teenieCapital,
    name: teenieName,
    flag: teenieFlag,
  },
}

export const CREATURE_MODE_IMAGES: Record<
  Exclude<CreatureCollection, 'countries'>,
  Record<AnimalMode, string>
> = {
  animals: { learn: animalLearn, solo: animalSolo, together: animalTogether },
  dinosaurs: {
    learn: dinosaurLearn,
    solo: dinosaurSolo,
    together: dinosaurTogether,
  },
  insects: { learn: insectLearn, solo: insectSolo, together: insectTogether },
  punirunes: {
    learn: puniruneLearn,
    solo: puniruneImage,
    together: puniruneTogether,
  },
  teeniepings: {
    learn: teenieLearn,
    solo: teenieSolo,
    together: teenieTogether,
  },
}

type CollectionPresentation = {
  value: CreatureCollection
  label: string
  singular: string
  icon: string
  actionImage: string | null
}

export const CREATURE_COLLECTIONS: Record<
  CreatureCollection,
  CollectionPresentation
> = {
  animals: {
    value: 'animals',
    label: 'Animals',
    singular: 'Animal',
    icon: animalImage,
    actionImage: null,
  },
  insects: {
    value: 'insects',
    label: 'Insects',
    singular: 'Insect',
    icon: insectImage,
    actionImage: insectImage,
  },
  dinosaurs: {
    value: 'dinosaurs',
    label: 'Dinosaurs',
    singular: 'Dinosaur',
    icon: dinosaurImage,
    actionImage: dinosaurImage,
  },
  teeniepings: {
    value: 'teeniepings',
    label: 'Teeniepings',
    singular: 'Teenieping',
    icon: teenieImage,
    actionImage: teenieImage,
  },
  punirunes: {
    value: 'punirunes',
    label: 'Punirunes',
    singular: 'Punirune',
    icon: puniruneImage,
    actionImage: puniruneImage,
  },
  countries: {
    value: 'countries',
    label: 'Countries',
    singular: 'Country',
    icon: countryGlobe,
    actionImage: countryGlobe,
  },
}

export const formatAnimalName = (name: string) =>
  name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
export const creatureLabel = (animal: CatalogAnimal) =>
  animal.kind === 'prehistoric' ? 'creature' : animal.kind
export const creatureDisplayName = (animal: CatalogAnimal) =>
  animal.kind === 'prehistoric'
    ? animal.displayName
    : animal.kind === 'country'
      ? animal.name
      : formatAnimalName(animal.name)
