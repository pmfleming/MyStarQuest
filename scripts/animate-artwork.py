"""Bake context-aware motion into existing artwork.

Each picture gets hand-authored motion that fits what it shows: the pencil
hand writes, the toothbrush scrubs, the spoon stirs. Only the named parts
move. More complex actions use layered scenes where parts of the picture
pass in front of or behind one another.

Motions live in scripts/artwork-motion.json. Coordinates are percentages of
the picture (0 = left/top, 100 = right/bottom). Each part is an ellipse that
moves as one piece and blends into its surroundings over the feather band:

    {"ellipse": [cx, cy, rx, ry, turn], "feather": 0.4, "pivot": [x, y],
     "rotate": [degrees, cycles, phase], "moveX": [...], "moveY": [...],
     "scale": [fraction, cycles, phase]}

`cycles` is how many times that movement repeats in one loop and `phase`
(0-1) shifts when it starts. "press": true keeps a movement to one side of
rest, for taps and key presses. "during": [start, end] limits a movement to
that slice of the loop (0-1), e.g. an alarm that rings and then rests.

A solid object (a clock, a ball, a block) should not bend at all. Give it a
"polygon" outline instead of an ellipse and it is cut out as its own layer
on a transparent background, the gap behind it is filled from its
surroundings, and the unchanged cut-out is moved over the top:

    {"polygon": [[x, y], ...], "pivot": [x, y], "rotate": [...], ...}

(An ellipse with "layer": true is cut out the same way.)

For a hand or prop that stays attached, set "blendOut" on a polygon to
fade its motion into the surrounding picture over that percentage of the
image size. This keeps the outlined area rigid without cutting a hole.

A movement can also be keyframed, so an action has a beginning, a middle
and an end (wind up, act, overshoot, settle) instead of a plain sway:

    "moveY": [[0, 0], [0.45, -0.8, "out"], [0.7, 5.5, "in"], [0.9, 5.5]]

Each key is [time 0-1, amount, ease into this key]; eases are "inOut"
(default), "in" (speeds up), "out" (slows down), "back" (overshoots) and
"linear".

An ellipse with "shine" moves a soft white reflection instead of moving
the underlying pixels. Animate its intensity between 0 and 1.

"glow" pulses an existing light inside an ellipse. Negative values dim
the source, zero preserves it, and positive values brighten it and cast
a soft halo in "glowColor" (RGB, 0-255). Use values from -1 to 1.

"scaleX" / "scaleY" stretch one way only, along the picture's axes before
any rotation (a jaw closing; a skipping rope swinging from overhead to
under the feet as scaleY goes from 0 to -2, which flips it about the
pivot). A cut-out can fade with keyframed "opacity" (1 = solid, 0 = gone).
"fillReach" (percent of the picture) says how far the surrounding colour is
carried into the gap behind a cut-out; set it per picture or per part.
For a ruled or striped background, set "fillDirection" on the picture to
"horizontal" or "vertical" to interpolate across the gap along that axis.

Some actions happen once rather than over and over: the block drops into
the basket and stays there. Give the picture "play": "once" and every
movement becomes a single glide from rest to its full amount over its
"during" slice ("ease": "fall" makes it speed up like a dropped object).
The animation plays through when the picture is drawn and then holds.

Usage:
    python scripts/animate-artwork.py            # bake everything
    python scripts/animate-artwork.py writing    # bake matching names
    python scripts/animate-artwork.py --review   # also write review sheets
Writes <name>-motion.webp beside each source. Use "motionFolder": true
to put it in a motion/ subfolder when the game enumerates the stills.
"""

import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "scripts/artwork-motion.json"

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("names", nargs="*", help="Only bake sources whose path contains one of these.")
parser.add_argument("--manifest", default=str(MANIFEST), help="Read motions from another file.")
parser.add_argument("--review", action="store_true", help="Write frame sheets to output/artwork-motion/.")
args = parser.parse_args()
manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
defaults = manifest["defaults"]


def smoothstep(value):
    t = np.clip(value, 0, 1)
    return t * t * (3 - 2 * t)


EASES = {
    "linear": lambda p: p,
    "in": lambda p: p * p,
    "out": lambda p: 1 - (1 - p) ** 2,
    "inOut": lambda p: p * p * (3 - 2 * p),
    "back": lambda p: 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2,
}


def wave(spec, t, part):
    if not spec:
        return 0.0
    if isinstance(spec[0], list):
        value = spec[0][1]
        for (t0, v0, *_), (t1, v1, *ease) in zip(spec, spec[1:]):
            if t >= t0:
                progress = min((t - t0) / max(t1 - t0, 1e-6), 1)
                value = v0 + (v1 - v0) * EASES[ease[0] if ease else "inOut"](progress)
        return value
    amplitude, cycles, phase = (list(spec) + [1, 0])[:3]
    if part.get("once"):
        start, end = part.get("during", [0, 1])
        progress = min(max((t - start) / (end - start), 0), 1)
        return amplitude * (progress**2 if part.get("ease") == "fall" else float(smoothstep(progress)))
    value = math.sin(2 * math.pi * (cycles * t + phase))
    if part.get("press"):
        value = max(value, 0)
    if "during" in part:
        start, end = part["during"]
        value *= float(smoothstep(min(t - start, end - t) / 0.06))
    return amplitude * value


def sources(part, t, xs, ys, width, height, forward=False):
    """Where each pixel comes from when the part moves as one rigid piece."""
    angle = math.radians(wave(part.get("rotate"), t, part))
    move_x = wave(part.get("moveX"), t, part) / 100 * width
    move_y = wave(part.get("moveY"), t, part) / 100 * height
    grow = 1 + wave(part.get("scale"), t, part)
    grow_x, grow_y = (grow + wave(part.get(key), t, part) for key in ("scaleX", "scaleY"))
    grow_x, grow_y = (value if abs(value) > 0.02 else 0.02 for value in (grow_x, grow_y))
    centre = part.get("pivot") or part.get("ellipse", [50, 50])[:2]
    pivot_x, pivot_y = centre[0] / 100 * width, centre[1] / 100 * height
    if forward:  # where the points (xs, ys) of the part end up
        px, py = (xs - pivot_x) * grow_x, (ys - pivot_y) * grow_y
        cos, sin = math.cos(angle), math.sin(angle)
        return pivot_x + cos * px - sin * py + move_x, pivot_y + sin * px + cos * py + move_y
    # Inverse of "stretch, then rotate about the pivot, then move".
    px, py = xs - move_x - pivot_x, ys - move_y - pivot_y
    cos, sin = math.cos(-angle), math.sin(-angle)
    return pivot_x + (cos * px - sin * py) / grow_x, pivot_y + (sin * px + cos * py) / grow_y


def sample(planes, src_x, src_y):
    return np.stack([map_coordinates(planes[..., c], [src_y, src_x], order=1, mode="constant") for c in range(planes.shape[-1])], axis=-1)


def fill_along_lines(pixels, lifted, direction):
    """Continue the colours on either side of each cut-out across its gap."""
    background = pixels.copy()
    lines, masks = background, lifted
    if direction == "vertical":
        lines, masks = background.swapaxes(0, 1), lifted.T
    for line, mask in zip(lines, masks):
        gap = np.flatnonzero(mask)
        known = np.flatnonzero(~mask)
        if gap.size and known.size:
            for channel in line.T:
                channel[gap] = np.interp(gap, known, channel[known])
    return background


def bake(entry):
    source = ROOT / entry["source"]
    size = entry.get("size", defaults["size"])
    frames_count = entry.get("frames", defaults["frames"])
    frame_ms = entry.get("frameMs", defaults["frameMs"])
    if "swimmer" in entry or any(entry.get(key) for key in ("flight", "jump", "dig", "reach", "owlReading", "globe")):
        image = Image.open(source).convert("RGBA")
        if "swimmer" in entry:
            from swimming import swim_frames
            frames = swim_frames(image, entry["swimmer"], size, frames_count)
        elif entry.get("flight"):
            from flight import flight_frames
            frames = flight_frames(image, size, frames_count)
        elif entry.get("jump"):
            from jumping import jump_frames
            frames = jump_frames(image, size, frames_count)
        elif entry.get("dig") == "paws":
            from bear_dig import bear_dig_frames
            frames = bear_dig_frames(image, size, frames_count)
        elif entry.get("dig"):
            from digging import dig_frames
            frames = dig_frames(image, size, frames_count)
        elif entry.get("reach"):
            from reaching import reach_frames
            frames = reach_frames(image, size, frames_count)
        elif entry.get("owlReading"):
            from owl_reading import reading_frames
            frames = reading_frames(image, size, frames_count)
        else:
            from globe import globe_frames
            frames = globe_frames(image, size, frames_count)
        save_animation(entry, source, frames, frame_ms, (0, 0, size, size))
        return
    once = entry.get("play") == "once"
    image = Image.open(source).convert("RGBA")
    if max(image.size) > size:
        image.thumbnail((size, size), Image.LANCZOS)
    width, height = image.size
    pixels = np.asarray(image, dtype=np.float32) / 255
    pixels[..., :3] *= pixels[..., 3:]  # premultiplied, so edges stay clean
    ys, xs = np.mgrid[0:height, 0:width].astype(np.float32)

    parts, layers, reflections, lights = [], [], [], []
    for part in entry["parts"]:
        part = {**part, "once": entry.get("play") == "once"}
        if part.get("layer"):
            cx, cy, rx, ry, turn = part["ellipse"]
            cos, sin = math.cos(math.radians(turn)), math.sin(math.radians(turn))
            ring = [(rx * math.cos(a), ry * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 96, endpoint=False)]
            part["polygon"] = [(cx + cos * x - sin * y, cy + sin * x + cos * y) for x, y in ring]
            part.setdefault("pivot", [cx, cy])
        if "polygon" in part:
            outline = [(x / 100 * width * 4, y / 100 * height * 4) for x, y in part["polygon"]]
            mask = Image.new("L", (width * 4, height * 4), 0)
            ImageDraw.Draw(mask).polygon(outline, fill=255)
            # A hard edge: at rest the cut-out and the picture behind it fit back together exactly.
            mask = (np.asarray(mask.resize((width, height), Image.BOX), dtype=np.float32)[..., None] >= 128).astype(np.float32)
            if part.get("blendOut"):
                reach = part["blendOut"] / 100 * max(width, height)
                distance = distance_transform_edt(mask[..., 0] == 0)
                weight = smoothstep(1 - distance / reach).astype(np.float32)
                parts.append((part, weight))
            else:
                layers.append((part, mask))
            continue
        cx, cy, rx, ry, turn = part["ellipse"]
        cos, sin = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        dx, dy = xs - cx / 100 * width, ys - cy / 100 * height
        distance = np.hypot((cos * dx + sin * dy) / (rx / 100 * width), (-sin * dx + cos * dy) / (ry / 100 * height))
        feather = part.get("feather", 0.4)
        weight = smoothstep((1 - distance) / feather).astype(np.float32)
        if "glow" in part:
            # Only the bright parts emit light. Dark foreground details
            # such as the firefly's leg stay separate from the lantern.
            luminance = pixels[..., :3] @ np.array([0.21, 0.72, 0.07], np.float32)
            core = weight * smoothstep((luminance - 0.16) / 0.36)
            blur = 0.06 * max(width, height)
            halo = gaussian_filter(core, sigma=blur)
            halo /= max(halo.max(), 1e-6)
            margin = np.minimum.reduce((xs, ys, width - 1 - xs, height - 1 - ys))
            halo *= smoothstep(margin / blur)
            colour = np.array(part["glowColor"], np.float32) / 255
            lights.append((part, core[..., None], halo[..., None], colour))
        elif "shine" in part:
            reflections.append((part, weight))
        else:
            parts.append((part, weight))
    if layers:
        # Lift the cut-outs off the picture. Behind each one, carry what surrounds it a
        # short way into the gap and leave the rest empty, like the background.
        lifted = np.maximum.reduce([mask[..., 0] for _, mask in layers]) > 0
        distance, nearest = distance_transform_edt(binary_dilation(lifted, iterations=3), return_indices=True)
        fill = pixels[nearest[0], nearest[1]]
        # Soften the carried-in colour so the gap has no hard streaks or blocks.
        soft = max(width, height) * entry.get("fillSoften", 0.8) / 100
        blurred = np.stack([gaussian_filter(fill[..., c], soft) for c in range(4)], axis=-1)
        # Where a cut-out borders empty background, take its soft edge with it.
        for _, mask in layers:
            edge = binary_dilation(mask[..., 0] > 0, iterations=3) & ~lifted & (fill[..., 3] < 0.05)
            mask[edge] = 1
        lifted = np.maximum.reduce([mask[..., 0] for _, mask in layers]) > 0
        layers = [(part, pixels * mask) for part, mask in layers]
        if "fillDirection" in entry:
            pixels = fill_along_lines(pixels, lifted, entry["fillDirection"])
        else:
            reach = np.zeros((height, width), np.float32)
            for part, sprite in layers:
                own = part.get("fillReach", entry.get("fillReach", 1.2)) / 100 * max(width, height)
                reach = np.maximum(reach, np.where(sprite[..., 3] > 0, own, 0))
            pixels = np.where(lifted[..., None], np.where((distance <= reach)[..., None], blurred, 0), pixels).astype(np.float32)
    moving = np.zeros((height, width), bool)
    for _, weight in parts:
        moving |= weight > 0
    for _, core, halo, _ in lights:
        moving |= (core[..., 0] + halo[..., 0]) > 0
    for part, mask in [(part, sprite[..., 3]) for part, sprite in layers] + reflections:
        # Everywhere the cut-out or reflection reaches during the loop.
        rows, cols = np.where(mask > 0)
        corner_x = np.array([cols.min(), cols.max(), cols.min(), cols.max()], np.float32)
        corner_y = np.array([rows.min(), rows.min(), rows.max(), rows.max()], np.float32)
        for index in range(frames_count):
            to_x, to_y = sources(part, index / max(frames_count - 1, 1), corner_x, corner_y, width, height, forward=True)
            x0, x1 = int(max(to_x.min() - 3, 0)), int(min(to_x.max() + 4, width))
            y0, y1 = int(max(to_y.min() - 3, 0)), int(min(to_y.max() + 4, height))
            moving[y0:y1, x0:x1] = True
    rows, cols = np.where(moving)
    top, bottom, left, right = rows.min(), rows.max() + 1, cols.min(), cols.max() + 1
    box = (slice(top, bottom), slice(left, right))

    frames = []
    for index in range(frames_count):
        t = index / (frames_count - 1) if once else index / frames_count
        src_x, src_y = xs[box].copy(), ys[box].copy()
        for part, weight in parts:
            from_x, from_y = sources(part, t, xs[box], ys[box], width, height)
            src_x += weight[box] * (from_x - xs[box])
            src_y += weight[box] * (from_y - ys[box])
        frame = pixels.copy()
        frame[box] = sample(pixels, src_x, src_y)
        for part, sprite in layers:
            moved = sample(sprite, *sources(part, t, xs[box], ys[box], width, height))
            if "opacity" in part:
                moved = moved * min(max(wave(part["opacity"], t, part), 0), 1)
            frame[box] = moved + frame[box] * (1 - moved[..., 3:])
        for part, mask in reflections:
            coords = sources(part, t, xs[box], ys[box], width, height)
            shine = map_coordinates(mask, coords[::-1], order=1, mode="constant")
            strength = shine * wave(part["shine"], t, part)
            region = frame[box]
            region[..., :3] += (region[..., 3:] - region[..., :3]) * strength[..., None]
        for part, core, halo, colour in lights:
            power = wave(part["glow"], t, part)
            rgb, alpha = frame[..., :3], frame[..., 3:]
            if power < 0:
                rgb *= 1 + core * power
            else:
                rgb += (alpha - rgb) * core * power * (0.25 + 0.75 * colour)
                # Cast coloured light behind the silhouette, with a much
                # weaker reflection on the opaque surfaces around it.
                spill = halo * power * (1 - 0.81 * alpha)
                rgb += (1 - rgb) * colour * spill
                alpha += (1 - alpha) * spill
        alpha = np.clip(frame[..., 3:], 1e-6, 1)
        frame[..., :3] = np.where(frame[..., 3:] > 0, frame[..., :3] / alpha, 0)
        frames.append(Image.fromarray((np.clip(frame, 0, 1) * 255).round().astype(np.uint8), "RGBA"))

    save_animation(entry, source, frames, frame_ms, (left, top, right, bottom))


def save_animation(entry, source, frames, frame_ms, bounds):
    left, top, right, bottom = bounds
    width, height = frames[0].size
    frames_count = len(frames)
    once = entry.get("play") == "once"
    folder = source.parent / "motion" if entry.get("motionFolder") else source.parent
    folder.mkdir(exist_ok=True)
    destination = folder / f"{source.stem}-motion.webp"
    frames[0].save(
        destination,
        save_all=True,
        append_images=frames[1:],
        duration=frame_ms,
        loop=1 if once else 0,
        lossless=entry.get("lossless", False),
        quality=entry.get("quality", defaults["quality"]),
        method=4,
        minimize_size=True,
    )
    print(f"{source.stem}: {destination.stat().st_size // 1024} KB, {width}x{height}, {frames_count} frames")

    if args.review:
        review = ROOT / "output/artwork-motion"
        review.mkdir(parents=True, exist_ok=True)
        pad = 24
        crop = (max(left - pad, 0), max(top - pad, 0), min(right + pad, width), min(bottom + pad, height))
        picks = [frames[round(i * (frames_count - 1) / 5) if once else round(i * frames_count / 6) % frames_count].crop(crop) for i in range(6)]
        zoom = max(1, round(300 / max(picks[0].size)))
        sheet = Image.new("RGB", (sum(p.width for p in picks) * zoom, picks[0].height * zoom), (255, 240, 246))
        x = 0
        for pick in picks:
            pick = pick.resize((pick.width * zoom, pick.height * zoom), Image.LANCZOS)
            sheet.paste(pick, (x, 0), pick)
            x += pick.width
        sheet.save(review / f"{source.parent.name}-{source.stem}.jpg", quality=88)


for entry in manifest["artwork"]:
    if not args.names or any(name in entry["source"] for name in args.names):
        bake(entry)
