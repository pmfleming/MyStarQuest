import pikachuImage from './pikachu-english-cards.svg'
import japanesePikachuImage from './pikachu-japanese-cards.svg'
import legoPokemonImage from './lego-pokemon.webp'
import yoshiEggImage from './YoshiEgg.webp'
import teeniepingImage from './teenieping.webp'
import clawGameTeenieImage from './claw-game-teenie.webp'
import clawGamePrincessImage from './claw-game-princess.webp'
import magazinesTeenieImage from './magazines-teenie.webp'
import magazinesPrincessImage from './magazines-princess.webp'
import cardboardModelTeenieImage from './cardboard-model-teenie.webp'
import cardboardModelPrincessImage from './cardboard-model-princess.webp'
import stationeryPrincessImage from './stationery-princess.webp'
import stationeryTeenieImage from './stationery-teenie.webp'
import legoPrincessImage from './lego-princess.webp'
import legoTeenieImage from './lego-teenie.webp'
import stickerBookImage from '../teenie/prop/sticker.webp'
import { getSpellingImage } from '../../data/spellingAssets'
import type { ThemeId } from '../../ui/themeOptions'

const rewardImageOptions = [
  { id: '', label: 'No image' },
  { id: 'teenieping', label: 'Teenieping', image: teeniepingImage },
  { id: 'yoshiEgg', label: 'Hatchin Yoshi', image: yoshiEggImage },
  { id: 'pikachu', label: 'English Pokémon cards', image: pikachuImage },
  {
    id: 'pikachuJapanese',
    label: 'Japanese Pokémon cards',
    image: japanesePikachuImage,
  },
  { id: 'legoPokemon', label: 'LEGO Pokémon', image: legoPokemonImage },
  { id: 'clawGame', label: 'Claw game', image: clawGamePrincessImage },
  { id: 'magazines', label: 'Magazines', image: magazinesPrincessImage },
  {
    id: 'cardboardModel',
    label: 'Cardboard model',
    image: cardboardModelPrincessImage,
  },
  { id: 'stickerBook', label: 'Sticker book', image: stickerBookImage },
  {
    id: 'stationery',
    label: 'Stationery binder',
    image: stationeryPrincessImage,
  },
  { id: 'lego', label: 'LEGO', image: legoPrincessImage },
]

const rewardImages = new Map(
  rewardImageOptions.map(({ id, image }) => [id, image])
)
rewardImages.set('pinkPrincess', teeniepingImage)

const teenieRewardImages = new Map([
  ['clawGame', clawGameTeenieImage],
  ['magazines', magazinesTeenieImage],
  ['cardboardModel', cardboardModelTeenieImage],
  ['stationery', stationeryTeenieImage],
  ['lego', legoTeenieImage],
])

export const getRewardImage = (imageKey = '', themeId: ThemeId = 'princess') =>
  (themeId === 'teenie' ? teenieRewardImages.get(imageKey) : undefined) ??
  rewardImages.get(imageKey)

export const getRewardImageOptions = (themeId: ThemeId) =>
  rewardImageOptions.map((option) => ({
    ...option,
    image: getRewardImage(option.id, themeId),
  }))

export const getRewardOverlayImage = (title: string, imageKey?: string) =>
  imageKey === 'legoPokemon' ? getSpellingImage(title) : undefined
