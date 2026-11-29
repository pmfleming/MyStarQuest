# Who Am I country artwork

The collection has 60 cards, including separate entries for the United Kingdom, England, Scotland, Wales and Northern Ireland. Its European roster includes the microstates, Kosovo, Cyprus, Russia, Türkiye, Kazakhstan, Armenia, Azerbaijan and Georgia. China, Japan, North Korea, South Korea and Taiwan complete the set.

## Maps, flags and sizes

The country outlines come from the public-domain Natural Earth 1:10m map units. Ukraine and Russia use the Ukraine boundary variant, which places Crimea in Ukraine. The UK includes Northern Ireland. The France, Norway and Netherlands outlines show their European map units. Small outlying islets are omitted at card scale. [Natural Earth map units](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-details/) · [Natural Earth source layers](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson)

Each Learn map uses a shared illustrated continent and a separate country highlight. Both layers use the same projection, frame and aspect ratio. A coral pin marks a point inside the selected country, including at microstate scale. The Russia card shows its European part. Cyprus, the Caucasus countries, Kazakhstan and Türkiye use the Asia view.

The animal collection uses the same terrain style for its single- and multi-continent location clues. Natural Earth relief guides the placement of meadow, desert and snow terrain. The built-in image generator created the terrain using the original Amsterdam illustration as its style reference. Mountain, tree and desert details reuse the project's habitat artwork. [Continent artwork](../../src/assets/countries/continents) · [Animal location artwork](../../src/assets/animal-locations/expanded) · [Natural Earth relief](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-2/)

**Terrain prompt.** Make one seamless square terrain illustration to paint inside a children's atlas continent silhouette. Reference image is only for the MyStarQuest storybook art style: rounded bold forms, warm outline strokes, playful colors, soft cell shading, hand-painted highlights. Paint an unbroken field of BIOME. Elevated overhead, consistent light from upper left. A few lovingly drawn cartoon features, large clear shapes and broad sweeping areas of quiet color in between. Terrain goes edge to edge on every side. Zero horizon, sky, background, buildings, map outline, flags, dots, labels, borders or text. The result is a game ground tile, no isolated island or diorama.

| Terrain | Subject supplied for BIOME                                                                                                                                                                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| meadow  | sunny apple-green meadows, gently contoured hillocks with curved grass tufts, one little grove of rounded deciduous tree canopies, a few boulders, a scattering of little cream wildflowers. Use large-scale, simple forms, honey highlights and soft teal shadows |
| desert  | warm ochre sand dunes with sweeping curved contours, toasted-orange shaded sides and golden sunlit crests. Stylized smooth sandstone boulders and a few small tufts of sage-green vegetation                                                                       |
| snow    | a snowy blue-white alpine tundra with soft blue shadows in shallow smooth drifts, occasional exposed gray rocks and a few dark teal fir trees. Pale gold sunlight on the snowy ridges                                                                              |

Each silhouette is projected to a local Lambert azimuthal equal-area projection in kilometres. Outline cards fit the shape to the frame. Portugal’s outline shows the Azores and Madeira in labelled insets. Its size comparisons move the island groups beside the mainland while keeping them at the same scale as both mainland silhouettes. Each size-card SVG contains three named views (`nl`, `ie`, `tw`) for the Netherlands, Ireland and Taiwan. Each view applies the same pixels-per-kilometre scale to both shapes. A dotted ring locates a very small outline. The compact caption uses rounded ratios of published total areas, including inland waters.

Spain’s outline and all three size comparisons show its Iberian mainland. The multipliers use the mainland area of 493,514 km². [Geography of Spain](https://www.lamoncloa.gob.es/lang/en/espana/historyandculture/geography/Paginas/index.aspx)

Country names, capitals and total areas are adapted from the Countries database under ODbL 1.0. The collection data is available in [countries.json](../../src/data/countries.json) under the same licence. [Countries database](https://github.com/mledoze/countries) · [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/)

The four UK countries use the Office for National Statistics area to mean high water, including inland water, rounded to the nearest square kilometre. [ONS area measurements](https://www.data.gov.uk/dataset/6b2825aa-f9b9-42c8-b2b4-a44a08913d89/standard-area-measurements-for-the-countries-december-2024-in-the-uk)

Northern Ireland’s card shows the historical Ulster Banner. Its 640-pixel image comes from the public-domain artwork on Wikimedia Commons. [Ulster Banner artwork](https://commons.wikimedia.org/wiki/File:Flag_of_Northern_Ireland_%281953%E2%80%931972%29.svg)

The other flags are local copies of Flagcdn's 640-pixel images, displayed at their original aspect ratios. [Flagpedia](https://flagpedia.net/) · [Flagcdn](https://flagcdn.com/)

## Capital illustrations

Amsterdam, Dublin and Taipei use the project's original city icons. England reuses the London illustration. Edinburgh, Cardiff and Belfast use the London illustration as their style reference. The remaining capital illustrations were generated with the built-in image generator using the project's Amsterdam artwork as the visual reference. Each row gives the landmark used in the prompt. [Original city artwork](../../src/assets/cities) · [Capital illustrations](../../src/assets/countries/capitals)

> Create a single fully illustrated capital landmark sticker for the MyStarQuest children’s geography cards. Match the reference Amsterdam house exactly in art direction: warm storybook vector-like hand-painted shading, clean rounded umber contours, cheery aqua window glints, clear recognizable architectural silhouette and small attractive ground details. Depict LANDMARK with faithful distinguishing features and colors, centered and fully contained with generous transparent padding. Front or shallow three-quarter view, big simple shapes readable at 100px. No text, letters, signs, flag, labels, border, characters or frame. Transparent background.

| Capital            | Landmark prompt                                                                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Andorra la Vella   | Casa de la Vall, a compact brown rough-stone manor house with a corner turret and slate roofs against a hint of Pyrenean hillside         |
| Ankara             | Anıtkabir's monumental rectangular limestone colonnaded mausoleum on broad steps                                                          |
| Astana             | Baiterek Tower, a tall white lattice resembling branching tree limbs cradling a large gold sphere                                         |
| Athens             | the ancient Parthenon on a rocky Acropolis, pale Doric columns with an incomplete pediment                                                |
| Baku               | the squat, round limestone Maiden Tower with horizontal bands and a long attached buttress in the old town                                |
| Beijing            | the Hall of Prayer for Good Harvests at the Temple of Heaven with its circular three-tier blue roofs, red pillars and white terraces      |
| Belfast            | Belfast City Hall with its pale stone portico, central green copper dome and smaller corner domes                                         |
| Belgrade           | the Church of Saint Sava with white walls, large green copper dome, and gold crosses                                                      |
| Berlin             | Brandenburg Gate's classical sandstone columns carrying its green quadriga                                                                |
| Bern               | the medieval Zytglogge clock tower, large golden clock and small blue astronomical dial                                                   |
| Bratislava         | Bratislava Castle, white rectangular palace with red roof and four corner towers above the Danube                                         |
| Brussels           | Brussels Town Hall on the Grand-Place, a lacy Gothic facade and a slender off-centre spire                                                |
| Bucharest          | the broad symmetrical cream Palace of the Parliament, stacked terraces and neoclassical colonnades                                        |
| Budapest           | the riverside Hungarian Parliament Building with its red dome and symmetrical pale Gothic spires                                          |
| Cardiff            | the medieval Norman shell keep of Cardiff Castle, with steps climbing the green grassy motte                                              |
| Chișinău           | the white Nativity Cathedral with a dark central dome and portico alongside its detached bell tower                                       |
| City of San Marino | the Guaita fortress with its square stone tower and crenellated walls atop Mount Titano                                                   |
| Copenhagen         | Nyhavn, brightly colored historic gabled waterfront houses and a little wooden sailing boat                                               |
| Edinburgh          | Edinburgh Castle on Castle Rock, with its curved Half Moon Battery and taller stepped-gable palace                                        |
| Helsinki           | Helsinki Cathedral, white neoclassical facade on broad steps with one central green dome and four corner domes                            |
| Kyiv               | Saint Sophia Cathedral, white walls and green and gold domes in Ukrainian Baroque style                                                   |
| Lisbon             | Belém Tower, a pale crenellated square tower with ornate corner turrets on the blue Tagus                                                 |
| Ljubljana          | the Triple Bridge, three diverging pale stone balustraded paths crossing the green Ljubljanica river                                      |
| London             | Tower Bridge with two Gothic stone towers and pale blue suspension spans across the Thames                                                |
| Luxembourg City    | Adolphe Bridge, its great twin stone arch crossing a green wooded ravine                                                                  |
| Madrid             | Casa de la Panadería in Plaza Mayor with twin slate spires, frescoed facade and red arcades                                               |
| Minsk              | the National Library, a faceted blue glass rhombicuboctahedron resting on a low podium                                                    |
| Monaco             | the Prince's Palace overlooking the rock, cream arcades, a white clock tower and crenellated stone ramparts                               |
| Moscow             | Saint Basil's Cathedral with its cluster of colorful striped onion domes and red-brick towers                                             |
| Nicosia            | Büyük Han, an Ottoman courtyard inn with two stories of stone arcades and a tiny raised domed fountain kiosk                              |
| Oslo               | Oslo Opera House with its angular walkable white marble roof sloping into the blue fjord                                                  |
| Paris              | the tapering iron lattice Eiffel Tower, its four splayed legs and curved arch                                                             |
| Podgorica          | Millennium Bridge with its single leaning white pylon and fan of cables over the turquoise Morača River                                   |
| Prague             | Charles Bridge's stone arches over the Vltava and its dark Gothic Old Town Bridge Tower                                                   |
| Pristina           | the National Library of Kosovo, clustered concrete cubes in a dark metal lattice topped with small white domes                            |
| Pyongyang          | the Juche Tower, a tall tapered stone pillar topped with a red flame beside the Taedong River; architecture only, no lettering or slogans |
| Reykjavík          | Hallgrímskirkja's distinctive rising stepped concrete ribs and tall central bell tower                                                    |
| Riga               | the ornate red-brick House of the Blackheads with its decorated stepped gables and clock face                                             |
| Rome               | the Colosseum amphitheatre in Rome, including its curved rows of arches and broken sloping upper wall                                     |
| Sarajevo           | the wooden octagonal Sebilj drinking fountain with its blue-green domed roof and small stone steps                                        |
| Seoul              | Geunjeongjeon Hall at Gyeongbokgung Palace, a broad two-tier gray tiled Korean roof over red pillars on a raised stone terrace            |
| Skopje             | the low historic stone arch bridge across the Vardar river                                                                                |
| Sofia              | Alexander Nevsky Cathedral with clustered green copper roofs and a big golden central dome                                                |
| Stockholm          | Stockholm City Hall, long red brick waterfront hall with a tall square tower crowned by three golden crowns                               |
| Tallinn            | the medieval limestone Tallinn Town Hall, with a row of pointed arches and its single slender octagonal tower                             |
| Tbilisi            | Narikala, the winding reddish stone fortress walls and towers on a grassy hill above the old town                                         |
| Tirana             | the colorful Et'hem Bey Mosque with its small dome and single slender Ottoman minaret next to Tirana's square clock tower                 |
| Tokyo              | red-and-white Tokyo Tower, a steel lattice communications tower with two observation decks                                                |
| Vaduz              | Vaduz Castle, a hillside stone fortress with a square keep and reddish roofs                                                              |
| Valletta           | St John's Co-Cathedral's sun-warmed limestone facade between square bell towers                                                           |
| Vatican City       | St Peter's Basilica, its vast ribbed dome above a broad classical facade and curved colonnade                                             |
| Vienna             | St Stephen's Cathedral, one tall ornate Gothic spire beside its brightly patterned tiled roof                                             |
| Vilnius            | Gediminas' Tower, an octagonal red-brick tower with three levels on a green hill                                                          |
| Warsaw             | the Royal Castle's rose-colored facade and tall central Sigismund clock tower with a green copper roof                                    |
| Yerevan            | the pink tuff stone Government House clock tower and arcade on Republic Square                                                            |
| Zagreb             | Zagreb Cathedral, matching tall slender Gothic stone spires above the facade                                                              |
