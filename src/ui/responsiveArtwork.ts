import full0 from '../assets/themes/princess/practice-judo.webp'
import small0 from '../assets/themes/princess/practice-judo-256.webp'
import full1 from '../assets/themes/princess/practice-piano.webp'
import small1 from '../assets/themes/princess/practice-piano-256.webp'
import full2 from '../assets/themes/teenie/practice-judo.webp'
import small2 from '../assets/themes/teenie/practice-judo-256.webp'
import full3 from '../assets/themes/teenie/practice-piano.webp'
import small3 from '../assets/themes/teenie/practice-piano-256.webp'
import full4 from '../assets/rewards/claw-game-princess.webp'
import small4 from '../assets/rewards/claw-game-princess-256.webp'
import full5 from '../assets/rewards/claw-game-teenie.webp'
import small5 from '../assets/rewards/claw-game-teenie-256.webp'
import full6 from '../assets/rewards/magazines-princess.webp'
import small6 from '../assets/rewards/magazines-princess-256.webp'
import full7 from '../assets/rewards/magazines-teenie.webp'
import small7 from '../assets/rewards/magazines-teenie-256.webp'
import full8 from '../assets/rewards/cardboard-model-princess.webp'
import small8 from '../assets/rewards/cardboard-model-princess-256.webp'
import full9 from '../assets/rewards/cardboard-model-teenie.webp'
import small9 from '../assets/rewards/cardboard-model-teenie-256.webp'
import princessBinder from '../assets/rewards/stationery-princess.webp'
import princessBinderSmall from '../assets/rewards/stationery-princess-256.webp'
import teenieBinder from '../assets/rewards/stationery-teenie.webp'
import teenieBinderSmall from '../assets/rewards/stationery-teenie-256.webp'
import princessLego from '../assets/rewards/lego-princess.webp'
import princessLegoSmall from '../assets/rewards/lego-princess-256.webp'
import teenieLego from '../assets/rewards/lego-teenie.webp'
import teenieLegoSmall from '../assets/rewards/lego-teenie-256.webp'
import princessHomework from '../assets/themes/princess/school-homework.webp'
import princessHomeworkSmall from '../assets/themes/princess/school-homework-256.webp'
import teenieHomework from '../assets/themes/teenie/school-homework.webp'
import teenieHomeworkSmall from '../assets/themes/teenie/school-homework-256.webp'

const variants = new Map([
  [full0, `${small0} 256w, ${full0} 768w`],
  [full1, `${small1} 256w, ${full1} 768w`],
  [full2, `${small2} 256w, ${full2} 768w`],
  [full3, `${small3} 256w, ${full3} 768w`],
  [full4, `${small4} 256w, ${full4} 768w`],
  [full5, `${small5} 256w, ${full5} 768w`],
  [full6, `${small6} 256w, ${full6} 768w`],
  [full7, `${small7} 256w, ${full7} 768w`],
  [full8, `${small8} 256w, ${full8} 768w`],
  [full9, `${small9} 256w, ${full9} 768w`],
  [princessBinder, `${princessBinderSmall} 256w, ${princessBinder} 768w`],
  [teenieBinder, `${teenieBinderSmall} 256w, ${teenieBinder} 768w`],
  [princessLego, `${princessLegoSmall} 256w, ${princessLego} 768w`],
  [teenieLego, `${teenieLegoSmall} 256w, ${teenieLego} 768w`],
  [princessHomework, `${princessHomeworkSmall} 256w, ${princessHomework} 768w`],
  [teenieHomework, `${teenieHomeworkSmall} 256w, ${teenieHomework} 768w`],
])

export const artworkSrcSet = (src?: string) =>
  src ? variants.get(src) : undefined
