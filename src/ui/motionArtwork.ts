/**
 * Animated versions of artwork, baked by scripts/animate-artwork.py.
 *
 * A picture named `x-motion.webp` is the animated version of `x.webp`.
 * Who Am I keeps the animations in motion/ so that games which enumerate
 * the original files never offer an animation as a separate answer.
 */
const artwork = import.meta.glob<string>(
  [
    '../assets/themes/**/*.webp',
    '../assets/teenie/{ballet,gift,NoNo,OkeyDokey,lucky}*.webp',
    '../assets/country-mode-icons/*/*.webp',
    '../assets/**/motion/*-motion.webp',
    '../assets/animal-abilities-generic/*/*.webp',
    '../assets/animal-mode-icons/*.webp',
    '../assets/creature-mode-icons/*/*.webp',
    '../assets/animal-locations/europe.webp',
    '../assets/animals/*.webp',
    '../assets/dinosaurs/cartoon/*.webp',
    '../assets/insects/portraits/*.webp',
    '../assets/punirunes/{Airun,Pikarun,Ranrun}.webp',
    '../assets/teenie/{heart,allmine,allure}.webp',
    '../assets/teenie/{magic,prop}/heart.webp',
  ],
  { eager: true, query: '?url', import: 'default' }
)

const motionByStill = new Map<string, string>()
for (const [path, motion] of Object.entries(artwork)) {
  if (!path.endsWith('-motion.webp')) continue
  const still =
    artwork[path.replace('/motion/', '/').replace(/-motion\.webp$/, '.webp')]
  if (still) motionByStill.set(still, motion)
}

export const motionArtworkSrc = (src?: string) =>
  src ? motionByStill.get(src) : undefined
