# Teenieping game artwork

The Teeniepings collection now contains 159 Who am I cards after the [season 1–6 and prequel movie coverage audit](teenieping-coverage.md). The [completion preview](teenieping-completion.html) covers the 69 newly added cards. The sections below document the original artwork batches; castle scenery is excluded.

Each card has four clue illustrations; the completion batch reuses existing artwork where it fits:

| Clue  | Picture                                                   |
| ----- | --------------------------------------------------------- |
| Looks | Recognisable hairstyle, headwear, or physical detail      |
| Prop  | The character's tool or accessory, shown separately       |
| Theme | A simple visual symbol for an emotion, activity, or motif |
| Magic | The researched magical effect in action                   |

The original 87-card batch contains 348 transparent WebP files under `src/assets/teenie/{looks,prop,theme,magic}/{id}.webp`. Together with three custom cards and this completion batch, the current catalogue has 636 clue slots. The [original artwork preview](teenieping-artwork.html) and [completion preview](teenieping-completion.html) offer coloured backgrounds for checking transparency.

## Generation and sources

Artwork uses the built-in `image_gen` tool, with one call per clue image. Looks, Prop, and Magic use the corresponding existing portrait as a style and identity reference. Theme uses a symbolic scene without a character reference, so it does not reveal the answer; early successful symbolic scenes retain their original reference-based generation. The requested prompts are in [teenieping-image-prompts.json](teenieping-image-prompts.json). Selected output paths and actual prompts are recorded in [teenieping-image-outputs.json](teenieping-image-outputs.json), assembled from the individual records in `teenieping-generation`. Source PNG copies are kept in the ignored `output/teenieping/raw` directory.

The [research table](teenieping-research.html) links the character sources. These fan-wiki facts were researched through search-indexed text; the selected short themes are editorial descriptions for children.

Romi's temporary Romiping form is included as a bonus exception. Her game prop is the ordinary pink belt bag visible in the existing portrait; it is not claimed to be a magical tool. Her Magic clue describes friends turning her tiny, rather than an innate power.

## Transparency and packaging

Run `python scripts/prepare-teenieping-images.py` to copy sources and encode accepted images as WebP. The script requires actual RGBA transparency, preserves the original dimensions, and compares every alpha value before and after encoding. Images with opaque backgrounds, including painted checkerboards, are rejected for correction. It also rebuilds the artwork preview.

Use the preview on lilac, white, dark blue, and mint to check light outlines, holes between accessories, and soft magical effects. Alpha presence alone does not establish good edge quality.

## Game behaviour

Learn shows all four clues beside each portrait. Solo reveals Theme, Prop, Magic, then Looks, with three answer choices. Alternate forms of the answer's underlying identity are excluded from its distractors: Happying/Giggleping, Henryping/Frogping and Onlyping/Maskping. The two-player mode supports hiding and showing the main portrait while retaining the clue cards.

The game checks verify portrait coverage, 348 separate clue URLs, collection switching, clue order, answer handling, and two-player controls. On 9 September 2026, all 24 tests across the Animal, Insect, Teenieping, collection loading, Spelling, standard action list, and theme asset suites passed. TypeScript, the production build, and ESLint for the changed code also passed.

## Okeydokeyping and Nonoping — 9 September 2026

The supplied `OkeyDokey.webp` and `NoNo.webp` portraits retain their filenames. Spelling discovers them automatically; Who am I uses the `okeydokey` and `nono` profiles with explicit portrait mappings and four dedicated clue files each. Their portraits also serve as Continue and Confirm exit artwork respectively. Princess confirmation artwork is unchanged.

The eight additions were generated with the built-in image tool and exported with their alpha channels preserved. The complete collection passes transparency validation: 344 of 344 illustrations. Prompts and generation records are included in the manifests. Export only these additions with `python scripts/prepare-teenieping-images.py --characters okeydokey nono`; all other packaged assets are validated without re-encoding them.

The eight new clues were visually checked on white and dark blue. Phone-width browser checks confirmed that Nonoping resets once, Okeydokeyping preserves progress, the activity is disabled while choosing, and the action row fits in both themes.

## Memoping — 9 September 2026

The supplied `memo.webp` portrait is included in Spelling automatically and registered as Memoping in Who Am I. Four dedicated images cover her red-and-blonde braids, turquoise diary and pen, careful organisation, and diary notes coming true. The planning theme is an editorial explanation of meticulousness; the magic scene is an illustrative example. The character and episode sources are recorded in the research catalog.

Generate with the recorded built-in prompts, then export with `python scripts/prepare-teenieping-images.py --characters memo`; other packaged characters are validated without re-encoding.

All 348 illustrations pass transparency validation. Memoping's four additions were reviewed on white and dark blue and in Learn at phone width. Browser checks confirmed her portrait, all four clue cards, previous/next navigation, and a completed `memo` spelling round. The 17 tests across Spelling, Animal, Insect, Teenieping, and collection loading passed, as did the production build. The existing spelling catalog test was extended without adding a test case.
