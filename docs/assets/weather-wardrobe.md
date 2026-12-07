# Weather wardrobe

The weather panel stacks the theme landscape, sky and distant precipitation, character, clothing, meadow foreground and near weather effects. The character and its garments share a 512 × 512 transparent canvas. Keep the neck, hands and feet aligned to the base when replacing a garment. The weather tab icon uses the same base character and shows the live condition.

## Clothing rules

Moderate wind (20–39 km/h) lowers the wardrobe’s effective temperature by 5°C and strong wind (40 km/h or more) lowers it by 10°C. Missing temperature uses 18°C. Both characters use the same temperature bands for rain and freezing rain.

| Effective temperature    | Rain jacket                            |
| ------------------------ | -------------------------------------- |
| 5°C or below             | Blue padded waterproof parka           |
| Above 5°C and below 15°C | Berry lined jacket                     |
| 15°C to below 25°C       | Jade raincoat                          |
| 25°C and above           | Yellow vented shell with short sleeves |

Tights and boots accompany the two cold-weather jackets below 10°C. Snow, sleet or hail at an effective 0°C or below calls for a snowsuit, as does dry weather at −10°C or below. At an actual 35°C or above, the character adds a sundress and water bottle, with a visor in dry weather. The selector in `src/lib/weather/weatherVisuals.ts` specifies the drawing order and accessible description.

## Artwork and generation prompts

The built-in image generator used `src/assets/teenie/heart.webp` as the Heartsping reference and `src/assets/themes/princess/weather/characters/hot.webp` as the princess reference.

- **Character and garments, one sheet per theme.** Make a transparent three-column, two-row paper-doll sheet. Draw the reference character once, facing forward in a simple blush tunic. Preserve Heartsping’s pink curls, heart ears, violet eyes and gold mirror, and the princess’s brown hair, heart-jewelled crown and pink shoes. Draw the lilac cardigan, fleece-trimmed teal coat, plum parka, golden rain cape and coral summer dress as separate empty garments in the same pose and style.
- **Accessories.** Paint an aqua scarf, a pair of shearling-lined berry boots and a straw visor with a rose bow as three isolated front-view items on transparency.
- **Rain and temperature extremes.** Draw each base doll in its existing pose wearing a jade waterproof jacket with separate sleeves, a lightweight blue sundress with a separate water bottle, and a cobalt quilted snowsuit with mittens and earmuffs. Extract the garments from those fitted references and register the neckline, wrists and ankles against the shared character. Each scene still draws the same base doll.
- **Foreground.** Frame the bottom corners with clover, curved grass, white daisies and pink flower buds. Keep the center and sky transparent so the weather and character remain visible.

The aligned character and garment layers live in each theme’s `weather/layers/` folder. Tap the sky picture to cycle through sunny skies, mist, clouds, light precipitation, moderate precipitation and heavy precipitation. Wind cycles through 0, 10, 25 and 45 km/h. **Reset all to now** returns to live weather.

## Exploring the eighteen scenes

- At 18°C with calm wind, the six sky stages show sun, fog, partial cloud, drizzle, rain and heavy rain. Add a breeze on the clouds stage for an overcast sky.
- Heavy precipitation with strong wind shows hail above 2°C and below 15°C, or a thunderstorm at 15°C and warmer. Strong wind on the clear stage gives the windy landscape.
- Temperatures above 0°C through 2°C give sleet on any wet stage. Just below freezing (above −3°C through 0°C), light precipitation gives freezing rain. Other subzero wet settings give snow or heavy snow.
- On the clear stage with calm wind, 5°C and below is labelled cold. Dry cold keeps the same sky and terrain. Freezing rain shows glazed ice, and snow brings snow cover. Temperatures of 28°C and above give heat. The selected city's Explorer clock and solar times set dawn, daylight, dusk and night for both live weather and weather you change.

- **Landscapes.** Each theme’s `weather/environment.webp` supplies the exact terrain for every condition. Run `node scripts/build-weather-landscapes.mjs` to rebuild the nine WebPs in each theme’s `weather/landscapes/` folder. The compositor replaces sky pixels with the matching tile from `scripts/weather-skies.webp` and relights the original trees, castle, meadow and paving in place. The scene adds falling precipitation, fog, wind and foreground effects at runtime.
- **Foregrounds.** Paint separate transparent corner frames with puddles and dripping reeds, snowbanks, ice crystals, windswept leaves, dry seed heads and midnight foliage. The scene layers these from `src/assets/weather/foregrounds/` in front of the character and uses the original meadow flowers in fair weather.
- **Sky control illustrations.** Generate individual transparent cartoon tiles in each theme’s wardrobe style. Give the princess sun and crescent moon a jewelled crown and let a castle turret peek through lavender mist. Use Heartsping’s existing portrait as the reference for her sunny, sleepy crescent and mist scenes. The tiles live in each theme’s `weather/options/` folder.
- **Temperature-specific rainwear.** Use the fitted jade raincoat as a template and the original character as a reference. Draw three empty garments for each doll in its own pose. Give the blue parka padded sections and a cream collar, the berry jacket a lined collar and snap pockets, and the short-sleeved yellow shell a storm flap and coral trim. All six layers and the sky illustrations were created with the built-in image generator.
- **Controls.** Tap the top or bottom half of the thermometer for a 1°C step, or hold to repeat. The wind button and the meadow share the four striped windsocks from `src/assets/weather/controls/`.

Fit each visor by aligning the ends of the band with the character’s temples. The back rim is hidden by the head. The princess’s crown and Heartsping’s curls extend above the band. Fit collars to the neckline and each cuff to its own wrist, including Heartsping’s raised mirror hand. The boot layer includes fitted tights and sits behind the coat hem.
