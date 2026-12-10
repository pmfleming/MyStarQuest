"""Subset the app's variable fonts to the scripts the app shows.

Builds each .woff2 the app loads from its full .ttf master beside it, keeping
the weight axis and OpenType features but only Latin text, punctuation and
common symbols (accented European names such as Zoë, Ștefan or Đorđe included).
Characters outside these ranges fall back to the system font.

Requires: pip install fonttools brotli
Run:      python scripts/subset-fonts.py
"""

from pathlib import Path

from fontTools import subset

FONTS = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'fonts'
MASTERS = [
    'Nunito/Nunito-VariableFont_wght.ttf',
    'Merienda/Merienda-VariableFont_wght.ttf',
    'Fredoka/Fredoka-VariableFont_wdth,wght.ttf',
]
UNICODES = ','.join(
    [
        'U+0000-017F',  # Basic Latin, Latin-1 and Latin Extended-A
        'U+0218-021B',  # Romanian S/T with comma
        'U+0259',  # schwa
        'U+02BB-02BC,U+02C6,U+02DA,U+02DC',  # modifier apostrophes, accents
        'U+0300-0308',  # common combining accents
        'U+2000-206F',  # general punctuation
        'U+20AC',  # euro
        'U+2122',  # trade mark
        'U+2190-2195',  # arrows
        'U+2212,U+2215',  # minus, division slash
        'U+FEFF,U+FFFD',
    ]
)

for master in MASTERS:
    source = FONTS / master
    target = source.with_suffix('.woff2')
    before = target.stat().st_size if target.exists() else 0
    subset.main(
        [
            str(source),
            f'--unicodes={UNICODES}',
            '--layout-features=*',
            '--flavor=woff2',
            f'--output-file={target}',
        ]
    )
    print(f'{target.name}: {before} -> {target.stat().st_size} bytes')
