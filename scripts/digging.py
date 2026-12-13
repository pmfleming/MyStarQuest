"""Mightyping scoops soil out of the hole and tosses it onto the bank."""

from math import cos, radians, sin

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter


def mask(points):
    outline = Image.new("L", (384, 384))
    ImageDraw.Draw(outline).polygon(points, fill=255)
    return np.asarray(outline) > 0


def cut(pixels, keep):
    return Image.fromarray(np.where(keep[..., None], pixels, 0).astype("uint8"))


def artwork(image):
    pixels = np.asarray(image)
    y, x = np.indices(pixels.shape[:2])
    # Separate the rigid spade and both mittens from the pink dress.
    grip = mask([(97, 230), (104, 221), (112, 216), (124, 217), (135, 223),
                 (137, 232), (145, 241), (136, 250), (119, 244), (107, 243), (97, 237)])
    shaft = mask([(133, 236), (191, 271), (209, 286), (201, 299), (129, 244)])
    mitten = mask([(165, 258), (178, 250), (192, 252), (206, 259), (205, 272),
                   (197, 279), (182, 285), (170, 284), (164, 276)])
    blade = mask([(186, 303), (221, 275), (234, 282), (246, 293), (253, 303),
                  (258, 315), (258, 327), (255, 333), (249, 335), (234, 334),
                  (220, 331), (209, 326), (193, 315)])
    tool = pixels.copy()
    # Restore the white glove where it meets the transparent background.
    _, nearest = distance_transform_edt(pixels[..., 3] < 210, return_indices=True)
    holes = mitten & (pixels[..., 3] < 210)
    tool[holes] = pixels[tuple(nearest)][holes]
    # The source shows a full shovel. Continue its metallic pink edges
    # across the covered part of the blade for the empty return stroke.
    bowl = blade & ~shaft
    depth = distance_transform_edt(blade)
    light = np.exp(-depth / 7) + 0.45 * np.exp(-((depth - 2) / 1.3)**2)
    gloss = np.clip(light + 0.32 * np.exp(-((x - 213) / 10)**2), 0, 1)
    pink = np.stack((161 + 94 * gloss, 43 + 118 * gloss,
                     95 + 103 * gloss, np.full_like(x, 255)), axis=-1)
    tool[bowl] = pink[bowl]
    shovel = cut(tool, grip | shaft | mitten | blade)

    # Colour underneath the moving arms from neighbouring costume pixels.
    torso = mask([(0, 0), (320, 0), (320, 207), (202, 210), (191, 231),
                  (183, 263), (186, 278), (170, 289), (100, 292), (68, 274),
                  (78, 238), (99, 231), (103, 207), (0, 199)])
    hidden = grip | shaft | mitten
    distance = distance_transform_edt(~hidden)
    _, nearest = distance_transform_edt((distance < 3) | ~torso | (pixels[..., 3] < 220),
                                        return_indices=True)
    filled = gaussian_filter(pixels[tuple(nearest)], sigma=(4, 4, 0))
    weight = np.clip(1 - distance / 4, 0, 1)[..., None]
    body = cut(pixels * (1 - weight) + filled * weight, torso)
    feet = cut(pixels, mask([(91, 268), (184, 275), (187, 309), (180, 314),
                             (154, 317), (143, 300), (120, 310), (112, 324), (79, 322)]))

    # Mirror the unobscured half of the hole into the space under the scoop.
    # Draw the front lip again after the shovel so it can enter the ground.
    bank = pixels.copy()
    left = (x < 265) & (y >= 295) & (y < 345) & (x >= 147)
    bank[left] = pixels[y[left], 530 - x[left]]
    centre = (abs(x - 265) < 23) & (y >= 312) & (y < 347)
    bank[centre] = pixels[y[centre], 277 + abs(x[centre] - 265) // 2]
    earth = (y >= 295) & (x >= 147)
    rim = earth & (y > 345 - ((x - 264) / 18) ** 2)
    soil = cut(pixels, mask([(201, 310), (206, 302), (213, 301), (216, 293),
                             (225, 289), (237, 291), (247, 298), (253, 314),
                             (249, 328), (227, 331), (207, 321)]))
    soil_pixels = np.asarray(soil)
    brown = soil_pixels[..., 2] < soil_pixels[..., 0] * 0.6
    soil = cut(soil_pixels, brown)
    return body, feet, shovel, soil, cut(bank, earth), cut(bank, rim)


def rotate(offset, degrees):
    a = radians(degrees)
    x, y = offset
    return x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)


def attach(scene, sprite, pivot, point, degrees, scale=1):
    """Rigid placement about a joint in the source illustration."""
    c, s = cos(radians(degrees)) / scale, sin(radians(degrees)) / scale
    x, y = point
    transform = (c, s, pivot[0] - c * x - s * y, -s, c, pivot[1] + s * x - c * y)
    scene.alpha_composite(sprite.transform(scene.size, Image.Transform.AFFINE,
                                          transform, Image.Resampling.BICUBIC))


def sleeve(scene, shoulder, hand):
    # Round sleeve with the same highlight and shadow as the original.
    layer = Image.new("RGBA", scene.size)
    draw = ImageDraw.Draw(layer)
    for radius, colour, dx in [(18, "#ca577f", -1), (16, "#ed82aa", 0),
                               (13, "#fa9ebf", 2), (9, "#ffb9d1", 4)]:
        for u in np.linspace(0, 1, 24):
            x = shoulder[0] * (1 - u) + hand[0] * u + dx
            y = shoulder[1] * (1 - u) + hand[1] * u
            r = radius * (1 - 0.26 * u)
            draw.ellipse((x - r, y - r, x + r, y + r), colour)
    shaded = layer.filter(ImageFilter.GaussianBlur(2.5))
    shaded.putalpha(layer.getchannel("A").filter(ImageFilter.GaussianBlur(0.9)))
    scene.alpha_composite(shaded)


def scatter(soil):
    # Split the actual scoop into clods so the load breaks apart in flight.
    crop = soil.crop((200, 287, 255, 334))
    y, x = np.indices((crop.height, crop.width))
    seeds = [(14, 18), (23, 9), (34, 12), (43, 21), (8, 24),
             (20, 32), (31, 25), (45, 32), (34, 39)]
    cells = np.argmin([(x - u)**2 + (y - v)**2 for u, v in seeds], axis=0)
    return [(cut(np.asarray(crop), cells == i), (u, v)) for i, (u, v) in enumerate(seeds)]


def throw(scene, clods, t, release):
    # Release from the raised blade, with different velocities for each
    # clod. The cropped scoop starts at (200, 287) relative to the original.
    time, grip_x, grip_y, angle, _ = release
    shrink = max(0, 1 - max(0, t - 0.9) * 10)
    for i, (clod, pivot) in enumerate(clods):
        dx, dy = rotate((pivot[0] + 200 - 117, pivot[1] + 287 - 231), angle)
        start = (grip_x + dx, grip_y + 18 + dy)
        end = (328 + (i * 43) % 70, 339 + (i * 11) % 15)
        duration = 0.22 + 0.012 * (i % 5)
        u = min(1, (t - time) / duration)
        x = start[0] + (end[0] - start[0]) * u
        y = start[1] + (end[1] - start[1]) * u - 4 * (42 + i * 3) * u * (1 - u)
        if shrink > 0.05:
            attach(scene, clod, pivot, (x, y), angle + (270 - 60 * i) * u, shrink)


def dig_frames(image, size, count):
    body, feet, shovel, soil, ground, rim = artwork(image.resize((384, 384)))
    clods = scatter(soil)
    bank = Image.new("RGBA", (426, 426))
    bank.alpha_composite(ground, (0, 18))
    for x, y, angle, scale in [(331, 359, -8, 0.75), (376, 357, 23, 0.8),
                               (353, 355, 10, 0.94), (393, 368, 16, 0.25)]:
        attach(bank, soil, (227, 309), (x, y), angle, scale)
    # Time, handle x/y, shovel angle, and forward lean. The grip on the
    # shaft follows its own fixed point, never sliding along the handle.
    release = (0.63, 160, 235, -40, 6)
    keys = [(0, 116, 231, -11, 0), (0.10, 112, 226, -15, -3),
            (0.25, 143, 251, 14, 11), (0.34, 154, 261, 2, 13),
            (0.52, 140, 239, -31, 2), release,
            (0.73, 165, 241, -18, 8), (1, 116, 231, -11, 0)]
    frames = []
    for index in range(count):
        t = index / count
        for a, b in zip(keys, keys[1:]):
            if a[0] <= t < b[0]:
                u = (t - a[0]) / (b[0] - a[0])
                ease = u * u * (3 - 2 * u)
                x, y, angle, lean = np.array(a[1:]) + np.subtract(b[1:], a[1:]) * ease
                break
        scene = bank.copy()
        scene.alpha_composite(feet, (0, 18))
        waist = (145, 288 + 0.38 * lean)
        dx, dy = rotate((45, -54), lean)
        hx, hy = rotate((66, 34), angle)
        sleeve(scene, (waist[0] + dx, waist[1] + dy), (x + hx, y + 18 + hy))
        attach(scene, body, (145, 270), waist, lean)
        dx, dy = rotate((-38, -57), lean)
        sleeve(scene, (waist[0] + dx, waist[1] + dy), (x, y + 14))
        tool = Image.new("RGBA", scene.size)
        attach(tool, shovel, (117, 231), (x, y + 18), angle)
        if 0.25 <= t < release[0]:
            attach(tool, soil, (117, 231), (x, y + 18), angle)
        elif t >= release[0]:
            throw(scene, clods, t, release)
        # Conceal the buried blade beneath the near lip of the hole.
        scene.alpha_composite(tool.crop((0, 0, scene.width, 364)))
        scene.alpha_composite(rim, (0, 18))
        frames.append(scene.resize((size, size), Image.Resampling.LANCZOS))
    return frames
