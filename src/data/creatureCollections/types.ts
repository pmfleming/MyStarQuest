import type { AnimalFact, AnimalKnowledge } from '../animalKnowledgeTypes'
import type { InsectKnowledge } from '../insectKnowledge'
import type { TeeniepingKnowledge } from '../teeniepingKnowledge'
import type { DinosaurKnowledge } from '../dinosaurKnowledge'
import type { PuniruneKnowledge } from '../puniruneKnowledge'
import type { ThemeId } from '../themeIds'

export type CreatureCollection =
  | 'animals'
  | 'insects'
  | 'teeniepings'
  | 'dinosaurs'
  | 'punirunes'
  | 'countries'

export type CountryKnowledge = {
  kind: 'country'
  name: string
  capital: string
  flagDescription: string
  image: string
  locationImage: string
  mapContinent: string
  continentImage: string
  facts: VisualFact[]
}

export type CatalogAnimal =
  | (AnimalKnowledge & { kind: 'animal'; image: string })
  | (InsectKnowledge & { kind: 'insect' })
  | TeeniepingKnowledge
  | DinosaurKnowledge
  | PuniruneKnowledge
  | CountryKnowledge

export type VisualFact = AnimalFact & {
  illustration?: string
  illustrationFit?: 'cover' | 'contain'
  word?: string
  isAbility?: boolean
  detailPosition?: string
  detailScale?: number
  wrapCaption?: boolean
  countryClue?: boolean
  comparisons?: { word: string; text: string; illustration: string }[]
}

export type CreatureCollectionData = {
  catalog: CatalogAnimal[]
  getTeachingFacts: (
    animal: CatalogAnimal,
    themeId: ThemeId,
    useGenericAbilityImage?: boolean
  ) => VisualFact[]
}
