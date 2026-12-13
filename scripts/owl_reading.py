"""The Who Am I owl reads down a spread and turns a page."""

from math import cos, pi, sin

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import label, map_coordinates


def mask(points):
    outline = Image.new("L", (512, 512))
    ImageDraw.Draw(outline).polygon(points, fill=255)
    return np.asarray(outline) > 0


def layers(image):
    # Keep the covers, wings and page edges together in front of the reader.
    image = image.resize((512, 512), Image.Resampling.LANCZOS)
    pixels = np.asarray(image)
    islands, _ = label(pixels[..., 3] > 28)
    figure = islands == islands[180, 246]
    pages = mask([(128, 233), (148, 242), (163, 236), (185, 241),
                  (205, 250), (223, 263), (238, 280), (247, 301),
                  (265, 286), (292, 273), (324, 263), (348, 257),
                  (348, 263), (360, 262), (360, 267), (374, 272),
                  (412, 318), (412, 405), (165, 405), (92, 317)])
    head = mask([(85, 0), (412, 0), (412, 223), (351, 229), (326, 239),
                 (279, 257), (231, 256), (192, 252), (141, 241), (85, 227)])

    def cut(area):
        return Image.fromarray(np.where(area[..., None], pixels, 0).astype("uint8"))

    face = cut(figure & head & ~pages)
    base = cut(figure & ~head)
    # Continue the shoulder behind the book as the owl turns its head.
    padding = Image.new("RGBA", base.size)
    feather = image.crop((246, 259, 287, 274))
    for i in range(5):
        tile = feather.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if i % 2 else feather
        padding.paste(tile.resize((41, 58), Image.Resampling.BICUBIC), (150 + 41 * i, 209))
    chest = Image.new("L", base.size)
    ImageDraw.Draw(chest).ellipse((151, 210, 351, 322), 255)
    padding.putalpha(chest)
    base = Image.alpha_composite(padding, base)
    # Blend the old chin shadow into the newly exposed feathers.
    seam = Image.new("L", base.size)
    ImageDraw.Draw(seam).line([(205, 254), (278, 257), (317, 243)], 255, 12)
    base = Image.composite(base.filter(ImageFilter.GaussianBlur(6)), base,
                           seam.filter(ImageFilter.GaussianBlur(3)))
    book = cut(figure & pages)
    stars = []
    for x, y in [(421, 147), (111, 202), (400, 230), (102, 290)]:
        star = cut(islands == islands[y, x])
        stars.append((star.crop(star.getbbox()), (x + (24 if y == 230 else 0), y)))
    return base, face, book, stars


def look(face, gaze, line):
    # Translate each iris with its original highlights inside a fixed eye
    # opening. All other facial features remain on the rigid head layer.
    result = face.copy()
    y, x = np.indices((68, 68))
    for cx, cy, rx, ry, ix, iy, irx, iry in [
        (213, 197, 25, 26, 218, 197, 20.5, 24),
        (310, 168, 26, 28, 305.5, 172, 22.5, 25.5),
    ]:
        crop = (cx - 34, cy - 34, cx + 34, cy + 34)
        patch = np.asarray(face.crop(crop))
        ox, oy = x - 34, y - 34
        radius = np.hypot(ox / rx, oy / ry)
        edge = np.clip((1 - radius) * 18, 0, 1)
        # A soft ivory sclera is exposed when the iris moves down.
        shade = 41 * np.maximum(0, -oy / ry)**2 + 20 * radius**4
        white = np.array([255, 253, 249]) - shade[..., None]
        dx = ox - gaze * 6
        dy = oy - (7 + line * 4)
        iris = np.clip((1 - np.hypot(dx / irx, dy / iry)) * 16, 0, 1)
        coords = [dy + iy - cy + 34, dx + ix - cx + 34]
        colour = np.stack([map_coordinates(c, coords, order=1)
                           for c in patch[..., :3].transpose(2, 0, 1)], axis=2)
        inside = white + (colour - white) * iris[..., None]
        rgb = patch[..., :3] + (inside - patch[..., :3]) * edge[..., None]
        result.paste(Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")), crop)
    return result


def page(frame, u):
    # Sweep narrow strips from the spine towards the edge of the sheet.
    # Its far corner leads as it rises and trails as the page settles.
    sheet = Image.new("RGBA", (512, 264))
    draw = ImageDraw.Draw(sheet)
    rise = sin(pi * u)
    gutter = np.array([246, 307])

    def point(v, depth):
        turn = u - 0.06 * sin(2 * pi * u) * (1 - depth) * v
        angle = pi * turn
        curl = sin(angle)
        width = 96 + 13 * (1 - depth) - 7 * cos(angle)
        x = -width * cos(angle) * v + 3 * depth
        x += 8 * sin(pi * v) * curl
        y = -(48 + 11 * cos(angle)) * v - 10 * depth
        y -= 17 * sin(pi * v) + 31 * curl * depth + 3 * curl * v
        return tuple(2 * (gutter + (x, y) - (120, 185)))

    for v in np.linspace(0, 1, 100, endpoint=False):
        strip = [point(v, 0), point(v, 1), point(v + 0.01, 1), point(v + 0.01, 0)]
        shade = (1 - v)**4 * 36 + 15 * rise * (1 - cos(2 * pi * (v - u)))
        draw.polygon(strip, tuple(round(c - shade) for c in (255, 246, 221)))
    draw.line([point(v, 1) for v in np.linspace(0, 1, 60)], "#cd9054", 3)
    draw.line([point(1, v) for v in np.linspace(0, 1, 40)], "#d6a270", 3)
    if abs(cos(pi * u)) > 0.18:
        for i in range(4):
            for start, end in [(0.16, 0.44), (0.50, 0.89 - 0.1 * (i % 2))]:
                draw.line([point(v, 0.8 - i * 0.17)
                           for v in np.linspace(start, end, 16)], "#b78557", 3)
    frame.alpha_composite(sheet.resize((256, 132), Image.Resampling.LANCZOS), (120, 185))


def reading_frames(image, size, count):
    base, head, book, stars = layers(image)
    # The owl's left is screen right. Short pauses separate groups of
    # words, with a quick return to the start of the next line.
    keys = np.array([
        (0, 1, 0, 17), (0.08, 0.5, 0, 15), (0.16, -0.3, 0, 12),
        (0.26, -1, 0, 8), (0.31, -1, 0, 8), (0.38, 1, 1, 16),
        (0.47, 0.4, 1, 14), (0.55, -0.25, 1, 11), (0.64, -1, 1, 7),
        (0.69, -1, 1, 7), (0.79, 0, 0, 9), (0.91, 1, 0, 17),
        (1, 1, 0, 17),
    ])
    frames = []
    for i in range(count):
        t = i / count
        k = np.searchsorted(keys[:, 0], t, side="right")
        a, b = keys[k - 1], keys[k]
        u = (t - a[0]) / (b[0] - a[0])
        gaze, line, tilt = a[1:] + (b[1:] - a[1:]) * u**2 * (3 - 2 * u)
        frame = base.copy()
        face = look(head, gaze, line)
        face = face.rotate(-tilt, Image.Resampling.BICUBIC, center=(253, 226))
        # Look up just enough to let the curling page pass under the eyes.
        lift = 25 * sin(pi * (t - 0.61) / 0.36)**2 if 0.61 < t < 0.97 else 0
        position = (round(gaze * 5 - 8), round(14 + line * 6 - lift))
        # Contact shadow follows the chin without changing the silhouette.
        shadow = face.getchannel("A").filter(ImageFilter.GaussianBlur(6))
        shade = Image.new("L", frame.size)
        shade.paste(shadow, (position[0], position[1] + 5))
        painted = Image.composite(Image.new("RGBA", frame.size, "#622905"), frame,
                                  shade.point(lambda value: value // 2))
        painted.putalpha(frame.getchannel("A"))
        frame = painted
        frame.alpha_composite(face, position)
        if 0.69 < t < 0.96:
            page(frame, (t - 0.69) / 0.27)
        frame.alpha_composite(book)
        for j, (star, (x, y)) in enumerate(stars):
            scale = 0.84 + 0.16 * cos(4 * pi * t + j * 2)
            w, h = round(star.width * scale), round(star.height * scale)
            frame.alpha_composite(star.resize((w, h), Image.Resampling.LANCZOS),
                                  (x - w // 2, y - h // 2))
        frames.append(frame.resize((size, size), Image.Resampling.LANCZOS))
    return frames
