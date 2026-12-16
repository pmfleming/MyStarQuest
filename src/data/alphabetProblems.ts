import { shuffle } from '../lib/shuffle'
import { createAssetCatalog } from './assetCatalog'
import { PICTURE_WORD_SETS } from './pictureWordSets'

export type AlphabetPictureSet = 'mixed' | keyof typeof PICTURE_WORD_SETS
export type LetterPosition = 'first' | 'anywhere'

const mixedPictures = createAssetCatalog(
  import.meta.glob<string>('../assets/alphabet/*.{png,jpg,jpeg,webp,svg}', {
    eager: true,
    import: 'default',
  })
).assets

const mixedByLetter = new Map<string, string[]>()
for (const { name, image } of mixedPictures) {
  const letter = name.charAt(0).toUpperCase()
  mixedByLetter.set(letter, [...(mixedByLetter.get(letter) ?? []), image])
}
const mixedGroups = Array.from(mixedByLetter)
const singleWords = (set: keyof typeof PICTURE_WORD_SETS) =>
  PICTURE_WORD_SETS[set].filter(({ name }) => /^\p{L}+$/u.test(name))
const singleWordSets = {
  firstWords: PICTURE_WORD_SETS.firstWords,
  animals: singleWords('animals'),
  countries: singleWords('countries'),
  insects: singleWords('insects'),
}

function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)]
  if (item === undefined) throw new Error('Empty alphabet picture set')
  return item
}

function getPrompt(set: AlphabetPictureSet, position: LetterPosition) {
  if (set === 'mixed') {
    const [letter, images] = pick(mixedGroups)
    return { letter, image: pick(images), maskedWord: '', key: letter }
  }
  const words =
    position === 'first' ? PICTURE_WORD_SETS[set] : singleWordSets[set]
  const { name, image } = pick(words)
  const word = name.toUpperCase()
  const index =
    position === 'first'
      ? 0
      : pick(Array.from(word.matchAll(/\p{L}/gu), (match) => match.index))
  const letter = word.charAt(index)
  const maskedWord =
    position === 'first'
      ? ''
      : word.slice(0, index) + '_' + word.slice(index + 1)
  return { letter, image, maskedWord, key: name }
}

export function generateAlphabetProblem(
  set: AlphabetPictureSet,
  position: LetterPosition
) {
  const prompt = getPrompt(set, position)
  const others = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').filter(
    (letter) => letter !== prompt.letter
  )
  const choices = shuffle([prompt.letter, ...shuffle(others).slice(0, 2)])
  return { ...prompt, choices }
}
