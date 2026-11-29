"""Compare the live wiki's seasons 1–6 and two prequel rosters to local cards.

Requires requests, beautifulsoup4 and Pillow. This is a read-only audit by
default. --restore-images restores missing credited portraits from the recorded
wiki URLs without overwriting existing artwork or changing card lore.
"""

import argparse
import io
import json
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
API = "https://catchteenieping.fandom.com/api.php"


def page(title):
    response = requests.get(API, params={"action": "parse", "page": title, "prop": "text", "format": "json"}, timeout=60)
    response.raise_for_status()
    return BeautifulSoup(response.json()["parse"]["text"]["*"], "html.parser")


def names(soup):
    result = set()
    for row in soup.select("table.fandom-table tr"):
        cell = row.find("td", recursive=False)
        link = cell.find("a") if cell else None
        if link and link.get("title"):
            result.add(link["title"])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--restore-images", action="store_true")
    args = parser.parse_args()
    coverage = json.loads((ROOT / "docs/assets/teenieping-coverage.json").read_text(encoding="utf-8"))
    profiles = json.loads((ROOT / "src/data/teeniepingProfiles.json").read_text(encoding="utf-8"))
    if args.restore_images:
        for record in coverage["downloads"] + coverage.get("supplementalDownloads", []):
            destination = (ROOT / record["path"]).resolve()
            assert destination.is_relative_to((ROOT / "src/assets/teenie").resolve())
            if destination.exists():
                continue
            response = requests.get(record["downloadUrl"], headers={"User-Agent": "Mozilla/5.0", "Referer": "https://catchteenieping.fandom.com/"}, timeout=60)
            response.raise_for_status()
            destination.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(io.BytesIO(response.content)) as image:
                image.save(destination, "WEBP", quality=92, method=6, exact=True)

    by_scope = {f"season-{n}": names(page(f"List of Teeniepings/Season {n}")) for n in range(1, 7)}
    # Select movie tabs by their known character names, not their index: new
    # television seasons must not silently shift which movies are audited.
    tabs = page("List of Teeniepings").select(".wds-tab__content")
    for scope, anchor in [("movie-1", "Truthping"), ("movie-2", "Shellyping")]:
        matches = [names(tab) for tab in tabs if anchor in names(tab)]
        if len(matches) != 1:
            raise RuntimeError(f"Could not identify exactly one {scope} roster")
        by_scope[scope] = matches[0]
    recorded = {scope: {r["wikiPage"] for r in coverage["roster"] if r["scope"] == scope} for scope in coverage["scope"]}
    catalog = {p["name"] for p in profiles}
    result = {
        "missingCards": sorted(set.union(*by_scope.values()) - catalog),
        "rosterChanges": {scope: {"added": sorted(actual - recorded[scope]), "removed": sorted(recorded[scope] - actual)} for scope, actual in by_scope.items() if actual != recorded[scope]},
        "uniqueNamedEntries": len(set.union(*by_scope.values())),
    }
    print(json.dumps(result, indent=2))
    if result["missingCards"] or result["rosterChanges"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
