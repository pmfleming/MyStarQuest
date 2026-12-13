"""Mightyping bounding over the striped hurdle in the Jump clue."""

from math import pi, sin

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import label


def pieces(image):
    # The source contains separate islands of colour for the character,
    # hurdle, stars and speed marks. Identify them by interior points.
    regions, _ = label(np.asarray(image.getchannel("A")) > 10)

    def pick(*points):
        ids = [regions[y, x] for x, y in points]
        if 0 in ids:
            raise ValueError(f"Missing Jump artwork at {points}")
        return Image.fromarray(np.where(np.isin(regions, ids)[..., None], image, 0).astype("uint8"))

    jumper = pick((201, 111))
    hurdle = pick((127, 304))
    stars = [pick((90, 196)), pick((305, 227))]
    trail = pick((110, 228), (110, 251), (146, 247))
    marks = pick((310, 146), (320, 159))

    # Pivot each boot under the fluffy hem, leaving the face and costume
    # together as a single sprite.
    hem = [(165, 230), (183, 237), (197, 242), (211, 241),
           (222, 237), (236, 227), (251, 217), (269, 213), (291, 212)]
    mask = Image.new("L", image.size)
    ImageDraw.Draw(mask).polygon(hem + [(291, 289), (165, 289)], fill=255)
    legs = Image.new("RGBA", image.size)
    legs.paste(jumper, mask=mask)
    jumper.paste((0, 0, 0, 0), mask=mask)
    rear, front = legs.copy(), legs.copy()
    rear.paste((0, 0, 0, 0), (232, 0, 384, 384))
    front.paste((0, 0, 0, 0), (0, 0, 232, 384))
    # Continue the pink costume beneath the hem so turning a leg cannot
    # open a seam between the hip and the moving dress.
    hips = Image.new("RGBA", image.size)
    ImageDraw.Draw(hips).ellipse((193, 221, 245, 251), legs.getpixel((213, 248)))
    return jumper, hips, rear, front, hurdle, stars, trail, marks


def place(scene, sprite, centre, position, scale):
    px, py = centre
    x, y = position
    bounds = sprite.getbbox()
    part = sprite.crop(bounds)
    size = (round(part.width * scale), round(part.height * scale))
    offset = (round(x + (bounds[0] - px) * scale), round(y + (bounds[1] - py) * scale))
    scene.alpha_composite(part.resize(size, Image.Resampling.LANCZOS), offset)


def jump_frames(image, size, count):
    body, hips, rear, front, hurdle, stars, trail, marks = pieces(image.resize((384, 384)))
    stage = 448
    obstacle = Image.new("RGBA", (stage, stage))
    obstacle.alpha_composite(hurdle, (16, 20))
    # Resample the hurdle just once. The source WebP is slightly translucent
    # even inside the bar, so make its interior opaque as the jumper passes.
    obstacle = obstacle.resize((size, size), Image.Resampling.LANCZOS)
    obstacle.putalpha(obstacle.getchannel("A").point(lambda a: 255 if a >= 245 else a))
    frames = []
    for i in range(count):
        # Hop out towards the viewer, then back. Both passes change depth
        # at the apex, with the feet already well clear of the bar.
        cycle = i * 2 / count
        forward = cycle < 1
        t = cycle % 1
        u = min(1, t / 0.8)
        depth = u if forward else 1 - u
        lift = 4 * u * (1 - u)
        bend = sin(pi * max(0, t - 0.8) / 0.2)
        scale = 0.78 + 0.16 * depth
        x = 138 + 193 * depth
        ground = 335 + 82 * depth
        y = ground - 121 * lift

        shadow = Image.new("RGBA", (stage, stage))
        radius = (60 - 24 * lift) * scale
        ImageDraw.Draw(shadow).ellipse(
            (x - radius, ground - 7, x + radius, ground + 6),
            fill=(106, 31, 99, round(75 - 55 * lift)),
        )
        background = shadow.filter(ImageFilter.GaussianBlur(5))

        pose = hips.copy()
        stride = lift ** 2 if forward else 0.25 * lift
        rear_leg = rear.rotate(32 * (1 - lift), Image.Resampling.BICUBIC, center=(209, 239))
        pose.alpha_composite(rear_leg, (0, -3))
        boot = front.rotate(-48 * (1 - stride), Image.Resampling.BICUBIC, center=(239, 226))
        pose.alpha_composite(boot, (0, round(20 * (1 - lift))))
        lean = -11 * (1 - lift) - 4 * bend
        upper = body.rotate(lean, Image.Resampling.BICUBIC, center=(214, 230))
        pose.alpha_composite(upper, (0, round(9 * bend)))
        if forward and lift > 0.45:
            opacity = min(1, max(0, (lift - 0.45) * 2.5))
            for detail in (trail, marks):
                faded = detail.copy()
                faded.putalpha(detail.getchannel("A").point(lambda a: a * opacity))
                place(background, faded, (217, 286), (x, y), scale)
        character = Image.new("RGBA", (stage, stage))
        place(character, pose, (217, 286), (x, y), scale)
        if lift > 0.6:
            for star, center, dx in zip(stars, [(90, 196), (305, 227)], [-119, 105]):
                place(character, star, center, (x + dx, y - 73), max(0.1, (lift - 0.6) * 2.5))
        scene = background.resize((size, size), Image.Resampling.LANCZOS)
        jumper = character.resize((size, size), Image.Resampling.LANCZOS)
        for layer in ((jumper, obstacle) if depth < 0.5 else (obstacle, jumper)):
            scene.alpha_composite(layer)
        frames.append(scene)
    return frames
