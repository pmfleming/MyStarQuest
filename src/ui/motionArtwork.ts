/**
 * Animated versions of artwork, baked by scripts/animate-artwork.py.
 *
 * A picture named `x-motion.webp` beside `x.webp` is the same artwork with
 * motion that fits what it shows (writing, stirring, brushing teeth…).
 */
const artwork = import.meta.glob<string>(
  [
    '../assets/themes/**/*.webp',
    '../assets/teenie/{ballet,gift,NoNo,OkeyDokey,lucky}*.webp',
    '../assets/country-mode-icons/*/*.webp',
  ],
  { eager: true, query: '?url', import: 'default' }
)

const motionByStill = new Map<string, string>()
for (const [path, motion] of Object.entries(artwork)) {
  if (!path.endsWith('-motion.webp')) continue
  const still = artwork[path.replace(/-motion\.webp$/, '.webp')]
  if (still) motionByStill.set(still, motion)
}

export const motionArtworkSrc = (src?: string) =>
  src ? motionByStill.get(src) : undefined
