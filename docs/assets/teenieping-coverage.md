# Teenieping season and movie coverage

Audited on **17 November 2026** against the live Catch! Teenieping Wiki MediaWiki API. The six season lists and the two movie tabs contain **155 distinct named characters, forms or groups**. All have a local portrait and a Who am I profile. **69 profiles were added**, bringing the game to **159 cards**, including the existing Romiping and three custom/bonus cards.

| Roster                                     | Listed entries (including returning characters) | Newly added cards |
| ------------------------------------------ | ----------------------------------------------: | ----------------: |
| Season 1                                   |                                              45 |                19 |
| Season 2                                   |                                              21 |                10 |
| Season 3                                   |                                              22 |                13 |
| Season 4                                   |                                              22 |                14 |
| Season 5                                   |                                              24 |                 4 |
| Season 6                                   |                                              25 |                 4 |
| Heartsping: Teenieping of Love             |                                               3 |                 2 |
| Teenieping: Legend of the Whale Heartstone |                                               4 |                 3 |

The machine-readable [coverage and image credits](teenieping-coverage.json) map every roster row to its profile and identity. The [research catalog](teenieping-profiles.json) records the individual character articles, revision IDs, four short clues and editorial notes. [Review the new cards](teenieping-completion.html) on light and dark backgrounds.

Seasonal outfits such as Dia/Flora/Berry/Star/Princess Heartsping share the existing Heartsping card. Named alternate forms remain separate cards: Maskping shares Onlyping's identity, as Happying/Giggleping and Henryping/Frogping already do. Trueping and the movie's Truthping are different characters. Nursepings, Choruspings and Soldierpings are group cards; their Magic clues describe their summoning or transformation rather than inventing innate powers. The Nursepings portrait shows the green-hatted member; the other three members are also downloaded under `src/assets/teenie/variants/`, alongside the movie mermaid forms and corrupted Truthping. The Choruspings source portrait is an episode screenshot because their article supplies no clean render. The app uses its clean, reference-based redraw for both the main portrait and Looks clue. Truthping, Muffping and Soldierpings also use reference-based redraws to replace blurry portraits; original downloads remain available as source references.

The three sea characters' individual articles document their props and transformations even though the movie roster descriptions are marked TBA. Their themes describe ocean motifs, not an unconfirmed emotion. Truthping has no documented magical tool, so his Prop clue uses his visible heart-shaped forehead mark. Season 7, unnamed background fairies, non-Teenieping creatures and characters not yet documented for a third movie are outside this audit.

## Artwork and attribution

All 69 new portraits were downloaded from the wiki's original image links and encoded as WebP without changing their designs. These are franchise images owned by SAMG Entertainment and other respective rights holders; hosting on a wiki does not make them freely licensed artwork. Each source file page and download URL is retained in the coverage manifest. Lore is paraphrased from community-maintained articles, not independently verified against every episode. Wiki text is available under its stated CC BY-SA terms; image rights are separate.

The additions retain the existing Looks / Prop / Theme / Magic format. Original portraits are reused for Looks where suitable, and existing symbolic theme artwork is reused where the subject matches. The remaining illustrations use the built-in image generation tool, with one image per clue. Every illustration featuring a Teenieping uses its local portrait from `src/assets/teenie/` as its identity reference. Symbolic theme images contain no named characters. Prompts, references and selected output paths are retained in `teenieping-completion-generation`; reuse mappings are in [the reuse manifest](teenieping-completion-reuse.json).

## Repeat the checks

- `python scripts/audit-teenieping-roster.py` compares current wiki rosters with the recorded coverage and game profiles. Requires requests and Beautiful Soup.
- `python scripts/audit-teenieping-roster.py --restore-images` also restores missing credited portraits without replacing existing assets. Requires Pillow.
- `python scripts/prepare-teenieping-completion.py` packages generated clue files, validates transparent alpha, checks all roster assets and rebuilds the review page. A fresh checkout validates committed exports when the original generation directory is unavailable.
- `npx vitest run tests/unit/data/teeniepingCoverage.test.ts tests/component/TeeniepingTester.test.tsx tests/component/CreatureCollectionLoading.test.tsx` checks coverage, image file signatures, identity grouping and game behaviour.

The original `prepare-teenieping-images.py` and its generation manifests describe the earlier artwork batch; the completion script and status file track this addition separately.

## Validation

The final live roster check found 155 unique named entries, no missing cards and no roster changes. All 276 new clue slots decode successfully; all 193 generated images pass transparency checks with their alpha preserved during WebP encoding. The 83 reuse mappings complete the set. All 90 pre-existing profile definitions are unchanged.

The coverage, Teenieping gameplay, collection loading and animal-session tests pass (six tests across four files). Browser checks of Allmineping and Allureping at 360px and 390px passed with all images loaded, no browser errors and no horizontal overflow. This visual check used the committed game components through a temporary read-only Vite override while unrelated interface edits were in progress; the final component tests ran against the current workspace. Original portraits, generated clue contact sheets and reused themes were visually reviewed.

The final `npm run build` completed successfully against the current workspace. Vite reports its existing large-chunk advisory.

Wiki appearance excerpts retained inside generation prompts are attributed to the corresponding character pages in the coverage manifest and remain available under [the wikiâ€™s CC BY-SA terms](https://www.fandom.com/licensing). New clue text is an editorial adaptation.
