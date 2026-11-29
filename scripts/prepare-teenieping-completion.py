"""Package the season/movie completion artwork and validate its coverage.

Requires Pillow. Run from any directory. Existing wiki portraits are retained;
only the new clue exports listed in the completion records are written.
"""

import json
import shutil
from html import escape
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ("looks", "prop", "theme", "magic")


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def main():
    coverage = read("docs/assets/teenieping-coverage.json")
    profiles = read("src/data/teeniepingProfiles.json")
    reuse = read("docs/assets/teenieping-completion-reuse.json")
    records = [json.loads(p.read_text(encoding="utf-8")) for p in sorted(
        (ROOT / "docs/assets/teenieping-completion-generation").glob("*.json")
    )]
    rejected = []
    for record in records:
        category, character = record["id"].split("/")
        assert category in CATEGORIES
        assert character in {p["profileId"] for p in coverage["downloads"]}
        destination = ROOT / "src/assets/teenie" / category / f"{character}.webp"
        source = Path(record["source"])
        # A fresh checkout can validate already packaged exports without access
        # to the original machine's generated-image directory.
        candidate = source if source.exists() else destination
        if not candidate.exists():
            rejected.append(record["id"])
            continue
        with Image.open(candidate) as image:
            extrema = image.getchannel("A").getextrema() if image.mode == "RGBA" else None
            if extrema is None or extrema[0] != 0 or extrema[1] < 250:
                rejected.append(record["id"])
                continue
            alpha = image.getchannel("A")
            corners = [(0, 0), (image.width - 1, 0), (0, image.height - 1), (image.width - 1, image.height - 1)]
            if alpha.histogram()[0] < image.width * image.height * 0.1 or any(alpha.getpixel(p) > 2 for p in corners):
                rejected.append(record["id"])
                continue
            if source.exists() and (not destination.exists() or destination.stat().st_mtime < source.stat().st_mtime):
                image.save(destination, "WEBP", quality=90, method=6, exact=True)
            with Image.open(destination) as exported:
                assert exported.getchannel("A").tobytes() == alpha.tobytes()

    # Some shared symbols reuse another new export; resolve them after encoding.
    for record in reuse:
        source = ROOT / record["source"]
        destination = ROOT / f"src/assets/teenie/{record['id']}.webp"
        if source.exists() and (not destination.exists() or source.read_bytes() != destination.read_bytes()):
            shutil.copyfile(source, destination)

    by_id = {p["id"]: p for p in profiles}
    missing = []
    for row in coverage["roster"]:
        profile = by_id.get(row["profileId"])
        if not profile:
            missing.append(f"profile/{row['profileId']}")
            continue
        portrait = profile.get("portraitId", profile["id"])
        paths = [portrait] + [f"{c}/{profile['id']}" for c in CATEGORIES]
        missing.extend(p for p in paths if not (ROOT / f"src/assets/teenie/{p}.webp").exists())

    sections = []
    added = {r["profileId"] for r in coverage["downloads"]}
    for profile in profiles:
        if profile["id"] not in added:
            continue
        cards = []
        for category in CATEGORIES:
            relative = f"../../src/assets/teenie/{category}/{profile['id']}.webp"
            cards.append(f'<figure><div><img src="{relative}" alt="{escape(profile["clues"][category])}" loading="lazy"></div><figcaption><b>{category.upper()}</b>{escape(profile["clues"][category])}</figcaption></figure>')
        portrait = profile.get("portraitId", profile["id"])
        sections.append(f'<section><h2><img src="../../src/assets/teenie/{portrait}.webp" alt="">{escape(profile["name"])}</h2><div class="cards">{"".join(cards)}</div></section>')
    html = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Teenieping completion artwork</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f1fa;color:#32263d;font:15px/1.5 system-ui}main{max-width:1180px;margin:auto;padding:24px}h1{font-size:32px}header{position:sticky;top:0;background:#f6f1faf2;z-index:2;padding:12px 0}button,input{font:inherit;padding:8px 12px;border:1px solid #a18cad;border-radius:12px;background:white;margin:4px}section{margin:24px 0 40px}h2{display:flex;align-items:center;gap:12px}h2 img{width:60px;height:66px;object-fit:contain}.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}figure{margin:0;border:1px solid #ddd0e3;border-radius:18px;background:white;overflow:hidden}figure>div{aspect-ratio:1;background:var(--preview,#e5d6ed);padding:12px}figure img{width:100%;height:100%;object-fit:contain}figcaption{padding:12px;min-height:92px}figcaption b{display:block;color:#865098;font-size:12px}a{color:#6f3d86}@media(max-width:700px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style><main><header><h1>69 new Teenieping cards</h1><p>Seasons 1–6 and the prequel movies. <a href="teenieping-coverage.json">Coverage and original image credits</a></p><input aria-label="Find character" placeholder="Name or clue"><button data-bg="#e5d6ed">Lilac</button><button data-bg="#fff">White</button><button data-bg="#182a3c">Dark blue</button></header>SECTIONS</main><script>document.querySelector('input').addEventListener('input',e=>document.querySelectorAll('section').forEach(s=>s.hidden=!s.textContent.toLowerCase().includes(e.target.value.toLowerCase())));document.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>document.documentElement.style.setProperty('--preview',b.dataset.bg)));</script></html>'''
    (ROOT / "docs/assets/teenieping-completion.html").write_text(html.replace("SECTIONS", "".join(sections)), encoding="utf-8")
    status = {"newCards": len(added), "newClueSlots": len(added) * 4, "generated": len(records), "reused": len(reuse), "missing": sorted(set(missing)), "rejected": rejected}
    (ROOT / "docs/assets/teenieping-completion-status.json").write_text(json.dumps(status, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(status, indent=2))
    if missing or rejected:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
