"""Spin the Countries Learn globe inside its original gold stand."""

import json
from math import radians, sin, cos, tau
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates


def land_mask(width, height):
    # Use the same TopoJSON as the interactive globe. Unwrap rings that
    # cross the date line before drawing both ends of the texture.
    path = Path(__file__).parent / "data/world-50m-2024.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    transform = data["transform"]
    arcs = [np.cumsum(a, axis=0) * transform["scale"] + transform["translate"]
            for a in data["arcs"]]
    land = Image.new("L", (width, height))
    draw = ImageDraw.Draw(land)
    for geometry in data["objects"]["land"]["geometries"]:
        for polygon in geometry["arcs"]:
            for i, ring in enumerate(polygon):
                points = np.concatenate([arcs[k] if k >= 0 else arcs[~k][::-1] for k in ring])
                x = (np.unwrap(points[:, 0], period=360) + 180) * width / 360
                y = (90 - points[:, 1]) * height / 180
                if abs(x[-1] - x[0]) > width / 2:
                    # The Antarctic coastline encloses the south pole.
                    x = np.r_[x, x[-1], x[0]]
                    y = np.r_[y, height, height]
                for offset in range(int(-x.max() // width) + 1, int(-x.min() // width) + 2):
                    draw.polygon(np.column_stack((x + offset * width, y)).ravel().tolist(),
                                 fill=255 if i == 0 else 0)
    return np.asarray(land) > 0


def landmarks(atlas, source):
    # Reuse the miniature pines, mountain peaks and clouds printed on the
    # original globe. Longitude and latitude keep them on the moving map.
    trees = source.crop((350, 298, 384, 330))
    red, green, _ = np.asarray(trees.convert("RGB"), dtype=float).transpose(2, 0, 1)
    trees.putalpha(Image.fromarray(np.clip((green - red) * 4, 0, 255).astype("uint8")))
    peaks = source.crop((351, 336, 407, 381))
    mask = Image.new("L", peaks.size)
    ImageDraw.Draw(mask).polygon([(0, 34), (8, 21), (14, 24), (33, 1), (44, 13),
                                  (49, 10), (55, 20), (49, 32), (21, 43)], 255)
    peaks.putalpha(mask)
    cloud = source.crop((192, 191, 270, 236))
    red = np.asarray(cloud.getchannel("R"), dtype=float)
    cloud.putalpha(Image.fromarray(np.clip((red - 87) * 3, 0, 240).astype("uint8")))

    def stamp(sprite, lon, lat, size):
        scale = size / sprite.height
        width = round(sprite.width * scale / cos(radians(lat)))
        stamp = sprite.resize((width, size), Image.Resampling.LANCZOS)
        x = round((lon / 360 + 0.5) * atlas.width - width / 2)
        y = round((0.5 - lat / 180) * atlas.height - size / 2)
        atlas.paste(stamp, (x, y), stamp)

    for lon, lat in [(-116, 46), (-73, -17), (11, 46), (39, 8), (86, 31), (99, 51)]:
        stamp(peaks, lon, lat, 54)
    for lon, lat in [(-95, 53), (-84, 36), (-61, -6), (-53, -15), (22, 1),
                     (26, -17), (35, 54), (68, 57), (108, 19), (120, 45), (143, -27)]:
        stamp(trees, lon, lat, 46)
    for lon, lat, height in [(-152, 16, 57), (-119, -21, 40), (-40, 35, 52),
                             (-22, -15, 41), (71, -15, 53), (155, 32, 46)]:
        stamp(cloud, lon, lat, height)


def texture(source):
    # Paint the land in the original illustration's green and gold palette.
    # Wrap the coast shading at the seam just as we wrap longitude below.
    w, h = 1536, 768
    land = np.pad(land_mask(w, h), ((0, 0), (40, 40)), mode="wrap")
    coast = (distance_transform_edt(land) - distance_transform_edt(~land))[:, 40:-40]
    coast = gaussian_filter(coast, 0.9, mode="wrap")
    rng = np.random.default_rng(42)
    grain = sum(gaussian_filter(rng.normal(size=(h, w)), s, mode="wrap") * s
                for s in (1, 4, 16))
    shelf = np.exp(-abs(coast) / 9)
    ocean = np.stack((9 + 12 * grain, 139 + 69 * shelf + 17 * grain,
                      236 + 16 * shelf + 11 * grain), axis=-1)
    grass = np.clip(np.minimum(coast / 16, 0.88) + grain * 0.42, 0, 1)
    terrain = np.stack((255 - grass * 160, 229 - grass * 38, 47 + grass * 8), axis=-1)
    slope = np.clip(coast / 4, 0, 1)
    dy, dx = np.gradient(slope)
    terrain += ((dx + dy) * 112 + grain * 19)[..., None]
    weight = np.clip(coast + 0.9, 0, 1)[..., None]
    atlas = Image.fromarray(np.clip(ocean + (terrain - ocean) * weight, 0, 255).astype("uint8"))
    landmarks(atlas, source)
    return np.asarray(atlas)


def globe_frames(image, size, count):
    # Project the visible hemisphere onto the hand-drawn rim. The screen
    # axis follows the two gold pivots, with the north pole tipped forward.
    world = texture(image)
    h, w = world.shape[:2]
    base = image.resize((size * 2, size * 2), Image.Resampling.LANCZOS)
    y, x = (np.indices((base.height, base.width)) + 0.5) * 768 / base.width
    dx, dy = x - 399, y - 334
    radius = np.hypot(dx, dy)
    disc = radius < 250
    angle = np.arctan2(dy[disc], dx[disc])
    rim = 248 - 2 * np.cos(4 * angle)
    r = radius[disc] / rim
    sx, sy = dx[disc] / rim, dy[disc] / rim
    sz = np.sqrt(np.maximum(0, 1 - r**2))
    tilt, elevation = radians(21), radians(20)
    east = sx * cos(tilt) - sy * sin(tilt)
    north = -sx * sin(tilt) - sy * cos(tilt)
    lat = np.arcsin(np.clip(north * cos(elevation) + sz * sin(elevation), -1, 1))
    lon = np.arctan2(east, sz * cos(elevation) - north * sin(elevation))
    row = np.clip((0.5 - lat / np.pi) * h, 0, h - 1)
    col = (0.5 + (lon + radians(12)) / tau) * w

    # Keep the lighting in screen space as the surface rotates underneath.
    light = (0.78 + 0.26 * sz - 0.13 * sy - 0.05 * sx)[:, None]
    glow = np.clip((r - 0.79) / 0.21, 0, 1)[:, None] ** 2
    original = np.asarray(base)[disc, :3].astype(float)
    gloss = np.clip((original[:, 0] - 94) / 150, 0, 1)
    gloss *= (sy < -0.63) & (sx > -0.05) & (r > 0.86) & (original[:, 2] > 232)
    opacity = np.clip((rim - radius[disc] - 5) / 6, 0, 1)[:, None]
    # A strip of the old map reaches into the glass rim on the right.
    # Fade to the cyan of the adjacent glass there as land rotates away.
    edge = (r > 0.93) & (sx > 0.63) & (original[:, 1] > 140) & (original[:, 2] < 225)
    original[edge] = (48, 204, 247)
    frames = []
    for i in range(count):
        coords = [row, col - w * i / count]
        rgb = np.stack([map_coordinates(c, coords, order=1, mode="grid-wrap")
                        for c in world.transpose(2, 0, 1)], axis=1)
        paint = rgb * light + glow * [23, 86, 102]
        paint += (255 - paint) * gloss[:, None]
        result = np.array(base)
        result[disc, :3] = np.clip(original + (paint - original) * opacity, 0, 255)
        frame = Image.fromarray(result).resize((size, size), Image.Resampling.LANCZOS)
        frames.append(frame)
    return frames
